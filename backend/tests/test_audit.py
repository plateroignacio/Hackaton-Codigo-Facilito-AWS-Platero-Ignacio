from dataclasses import replace
import json
import socket

import pytest
from botocore.exceptions import StubResponseError

from conftest import CTX, REGION
from nuvarkis.application.audit import MVP, audit
from nuvarkis.adapters.reader import Reader, READS
from test_contracts import DATA, validator
from test_identities import AUTH, EMPTY
from test_resources import S3

LISTS = [
    ("s3", "list_buckets", {"Buckets": []}, S3),
    ("ec2", "describe_security_groups", {"SecurityGroups": []}, {}),
    ("iam", "list_users", {"IsTruncated": False, "Users": []}, {}),
    ("iam", AUTH, EMPTY, {}),
    ("ec2", "describe_volumes", {"Volumes": []}, {}),
    ("cloudtrail", "describe_trails", {"trailList": []}, {"includeShadowTrails": True}),
]


def inventory(aws, responses):
    for (service, method, empty, params), answer in zip(LISTS, responses, strict=True):
        aws.queue(service, method, empty if answer is None else answer, params)


@pytest.mark.parametrize("index", range(6))
@pytest.mark.parametrize("failure", [True, False])
def test_library(aws, index, failure):
    service, method, empty, params = LISTS[index]
    aws.queue(service, method, "AccessDenied" if failure else empty, params)
    expected = "UNKNOWN" if failure else ("FAIL" if index == 5 else "NOT_APPLICABLE")
    aws.one(index+1, expected)


def test_no_transport_or_unexpected_calls(aws):
    with pytest.raises(AssertionError):
        socket.getaddrinfo("fixture.invalid", 443)
    with pytest.raises(ValueError):
        Reader(aws, REGION).read("ec2", "unsupported")
    aws.queue("ec2", "describe_volumes", {"Volumes": []})
    with pytest.raises(StubResponseError):
        audit(aws, CTX, profile=[MVP[1]])
    aws.one(5, "NOT_APPLICABLE")


def test_profile_boundaries(aws):
    for ctx, opts in [(CTX, {"mode": "demo"}), (replace(CTX, region="us-west-2"), {}),
                      (replace(CTX, reference_key=b""), {}), (CTX, {"profile": MVP*2})]:
        with pytest.raises(ValueError):
            audit(aws, ctx, **opts)
    assert not aws.opened
    extra = replace(MVP[4], id="NUV-007", collect=lambda _: [("synthetic", True)])
    result = audit(aws, CTX, profile=[extra])
    assert result.controls[0]["status"] == "PASS"
    with pytest.raises(ValueError):
        result.for_scan()
    assert len(MVP) == 6


def test_temporary_expired(aws):
    aws.queue("ec2", "describe_volumes", "ExpiredToken")
    aws.one(5, "UNKNOWN")
    assert aws.clients["ec2", REGION]._request_signer._credentials.token == "fixture"


def test_deadline(aws):
    result = aws.one(5, "ERROR", seconds=0, clock=lambda: 10)
    assert result["reasonCode"] == "DEADLINE"
    assert not aws.opened


@pytest.mark.parametrize("recover", [True, False])
def test_throttle(aws, recover):
    waits = []
    for reply in ["Throttling", "ServiceUnavailable",
                  {"Volumes": []} if recover else "ThrottlingException"]:
        aws.queue("ec2", "describe_volumes", reply)
    aws.one(5, "NOT_APPLICABLE" if recover else "ERROR", clock=lambda: sum(waits),
            jitter=lambda: 0.5, sleep=waits.append)
    assert waits == [0.1, 0.2]


def test_timeout_stops_before_excess_wait(aws):
    aws.queue("ec2", "describe_volumes", "RequestTimeout")
    result = aws.one(5, "ERROR", clock=lambda: 0, seconds=0.1, jitter=lambda: 1)
    assert result["reasonCode"] == "DEADLINE"


def test_cursor_errors(aws):
    aws.queue("iam", "list_users", {"IsTruncated": True, "Users": []})
    aws.one(3, "ERROR")
    for params in [{}, {"NextToken": "same"}]:
        aws.queue("ec2", "describe_volumes", {"Volumes": [], "NextToken": "same"}, params)
    aws.one(5, "ERROR")


def volumes(*names):
    return {"Volumes": [{"VolumeId": name, "Encrypted": False} for name in names]}


def test_partial_fail(aws):
    aws.queue("ec2", "describe_volumes", dict(volumes("v"), NextToken="more"))
    aws.queue("ec2", "describe_volumes", "AccessDenied", {"NextToken": "more"})
    result = audit(aws, CTX, profile=[MVP[4]])
    assert result.incomplete == {"NUV-005"}
    assert result.controls[0]["status"] == "FAIL"
    assert result.controls[0]["reasonCode"] == "PARTIAL_INVENTORY"
    with pytest.raises(ValueError, match="PARTIAL_INVENTORY"):
        result.for_scan()


def test_stable_and_redacted(aws, caplog):
    def run(ctx, a, b):
        aws.queue("ec2", "describe_volumes", dict(volumes(a), NextToken="next"))
        aws.queue("ec2", "describe_volumes", volumes(b, a), {"NextToken": "next"})
        return audit(aws, ctx, profile=[MVP[4]]).controls[0]["findings"]
    first = run(CTX, "PRIVATE-MARKER", "v")
    assert len(first) == 2 and first == run(CTX, "v", "PRIVATE-MARKER")
    other = run(replace(CTX, owner="other"), "v", "PRIVATE-MARKER")
    assert {f["resourceRef"] for f in first}.isdisjoint(f["resourceRef"] for f in other)
    assert "PRIVATE-MARKER" not in json.dumps(first) + caplog.text


def test_complete_profile_and_contract(aws):
    inventory(aws, [None, None, None, None, volumes("PRIVATE-MARKER"), None])
    results = audit(aws, CTX, profile=reversed(MVP)).for_scan()
    assert [c["ruleId"] for c in results] == [r.id for r in MVP]
    for c in results:
        validator("Control").validate(c)
    assert [c["status"] for c in results] == ["NOT_APPLICABLE"]*4 + ["FAIL", "FAIL"]
    assert "PRIVATE-MARKER" not in str(results)


def test_all_errors(aws):
    result = audit(aws, CTX, seconds=0)
    assert len(result.incomplete) == 6
    validator("Scan").validate(dict(DATA["base"], controls=result.for_scan(), status="FAILED",
                                    score=None, coverage=0, provisional=True))


def test_rule_isolation(aws, caplog):
    def broken(_):
        raise RuntimeError("PRIVATE-MARKER")
    inventory(aws, ["AccessDenied", None, None, None, None, None])
    profile = list(MVP)
    profile[5] = replace(profile[5], evaluate=broken)
    result = audit(aws, CTX, profile=profile)
    assert [c["status"] for c in result.controls] == ["UNKNOWN"] + ["NOT_APPLICABLE"]*4 + ["ERROR"]
    assert "PRIVATE-MARKER" not in repr(result) + caplog.text


def test_operation_matrix():
    assert READS == {
        "iam": {"list_users", "get_login_profile", "list_mfa_devices", AUTH},
        "cloudtrail": {"get_trail_status", "describe_trails"},
        "s3": {"get_bucket_policy_status", "get_bucket_acl", "list_buckets"},
        "ec2": {"describe_security_groups", "describe_volumes"},
    }
