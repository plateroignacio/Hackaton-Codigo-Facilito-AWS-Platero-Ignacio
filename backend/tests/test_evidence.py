"""Incomplete metadata and independent re-reads of synthetic corrections."""
import json
from pathlib import Path
import re

import pytest

from conftest import CTX
from nuvarkis.application.audit import audit, MVP
from nuvarkis.adapters.reader import READS, Reader
from test_identities import ALLOW, AUTH, DEVICE, EMPTY, LIMITED, LIST, NAME, PROFILE
from test_resources import ACL, NAME as BUCKET_NAME, PRIVATE, PUBLIC, S3, TRAIL, bucket, permission
from test_contracts import DATA, validator


@pytest.mark.parametrize("service,method,params,body,index", [
    ("ec2", "describe_volumes", {}, {}, 5),
    ("ec2", "describe_volumes", {}, {"Volumes": [{"Encrypted": True}]}, 5),
    ("ec2", "describe_security_groups", {}, {"SecurityGroups": [{"GroupId": "g"}]}, 2),
    ("cloudtrail", "describe_trails", {"includeShadowTrails": True}, {}, 6),
    ("s3", "list_buckets", S3, {"Buckets": [{}]}, 1),
    ("iam", AUTH, {}, {"IsTruncated": False}, 4),
    ("iam", AUTH, {}, dict(EMPTY, UserDetailList=[dict(UserId="X"*16)]), 4),
])
def test_incomplete(aws, service, method, params, body, index):
    aws.queue(service, method, body, params)
    aws.one(index, "UNKNOWN")


def test_independent_correction(aws, caplog, monkeypatch):
    observed = set()
    original = Reader.read

    def inspect(reader, service, method, **params):
        operation = aws.clients[service, CTX.region].meta.method_to_api_mapping[method]
        # S3's IAM action differs from the ListBuckets API operation.
        action = "ListAllMyBuckets" if (service, operation) == ("s3", "ListBuckets") else operation
        observed.add(service + ":" + action)
        return original(reader, service, method, **params)

    monkeypatch.setattr(Reader, "read", inspect)
    def scenario(risk):
        aws.queue("s3", "list_buckets", {"Buckets": [{"Name": BUCKET_NAME}]}, S3)
        bucket(aws, PUBLIC if risk else PRIVATE, ACL)
        sg = {"GroupId": "PRIVATE-MARKER", "IpPermissions": [permission()] if risk else []}
        aws.queue("ec2", "describe_security_groups", {"SecurityGroups": [sg]})
        aws.queue("iam", "list_users", LIST)
        aws.queue("iam", "get_login_profile", PROFILE, NAME)
        aws.queue("iam", "list_mfa_devices",
                  {"IsTruncated": False, "MFADevices": [] if risk else [DEVICE]}, NAME)
        document = json.dumps({"Statement": ALLOW if risk else LIMITED, "Id": "PRIVATE-MARKER"})
        user = dict(UserId="U"*16, AttachedManagedPolicies=[],
                    UserPolicyList=[dict(PolicyName="synthetic", PolicyDocument=document)])
        aws.queue("iam", AUTH, dict(EMPTY, UserDetailList=[user]))
        aws.queue("ec2", "describe_volumes",
                  {"Volumes": [{"VolumeId": "PRIVATE-MARKER", "Encrypted": not risk}]})
        aws.queue("cloudtrail", "describe_trails", {"trailList": [TRAIL]},
                  {"includeShadowTrails": True})
        aws.queue("cloudtrail", "get_trail_status", {"IsLogging": not risk},
                  {"Name": TRAIL["TrailARN"]})
        return audit(aws, CTX).for_scan()

    for risk in (True, False):
        controls = scenario(risk)
        assert len(controls) == 6
        assert all(c["status"] == ("FAIL" if risk else "PASS") for c in controls)
        assert "PRIVATE-MARKER" not in str(controls) + caplog.text
        # Scores are synthetic test inputs. The engine does not compute scores.
        validator("Scan").validate(dict(DATA["base"], controls=controls, score=0 if risk else 100))
    doc = Path(__file__).resolve().parents[2] / "docs/audit-engine.md"
    assert observed == set(re.findall(r"(?:s3|ec2|iam|cloudtrail):[A-Za-z]+",
                                      doc.read_text(encoding="utf-8")))
    assert len(observed) == sum(map(len, READS.values())) == 11


def test_explicit_partial_scan(aws):
    aws.queue("ec2", "describe_volumes", "UnauthorizedOperation")
    response = audit(aws, CTX, profile=[MVP[4]])
    controls = DATA["base"]["controls"].copy()
    controls[4] = response.controls[0]
    validator("Scan").validate(dict(DATA["base"], controls=controls, coverage=90,
                                    score=90, provisional=True, status="PARTIAL"))


def test_timeout_transport_without_network(aws, monkeypatch):
    waits = []
    client = aws.clients["ec2", CTX.region]
    def fail():
        raise TimeoutError("PRIVATE-MARKER")
    monkeypatch.setattr(client, "describe_volumes", fail)
    reader = Reader(aws, CTX.region, sleep=waits.append)
    reader.clients["ec2", CTX.region] = client
    assert reader.optional("ec2", "describe_volumes") == {}
    assert reader.issues == [("ERROR", "RETRY_EXHAUSTED")]
    assert len(waits) == 2
