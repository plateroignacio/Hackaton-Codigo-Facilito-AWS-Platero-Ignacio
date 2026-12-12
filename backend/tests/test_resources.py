import pytest

from conftest import REGION

S3 = {"BucketRegion": REGION, "MaxBuckets": 1000}
NAME = "private-marker-bucket"
BUCKET = {"Bucket": NAME}
PRIVATE = {"PolicyStatus": {"IsPublic": False}}
PUBLIC = {"PolicyStatus": {"IsPublic": True}}
ACL = {"Grants": []}


def acl(group):
    return {"Grants": [{"Grantee": {"Type": "Group", "URI":
            "http://acs.amazonaws.com/groups/global/" + group}, "Permission": "READ"}]}


def bucket(aws, policy, grants):
    aws.queue("s3", "get_bucket_policy_status", policy, BUCKET)
    aws.queue("s3", "get_bucket_acl", grants, BUCKET)


@pytest.mark.parametrize("policy,grants,expected", [
    (PUBLIC, ACL, "FAIL"), (PRIVATE, acl("AllUsers"), "FAIL"),
    (PRIVATE, acl("AuthenticatedUsers"), "FAIL"), (PRIVATE, ACL, "PASS"),
    ("NoSuchBucketPolicy", ACL, "PASS"), ("AccessDenied", ACL, "UNKNOWN"),
    (PRIVATE, "AccessDenied", "UNKNOWN"), ({}, ACL, "UNKNOWN"),
    (PUBLIC, "AccessDenied", "FAIL"), (PRIVATE, {}, "UNKNOWN"),
])
def test_s3(aws, policy, grants, expected):
    aws.queue("s3", "list_buckets", {"Buckets": [], "ContinuationToken": "next"}, S3)
    aws.queue("s3", "list_buckets", {"Buckets": [{"Name": NAME}]},
              dict(S3, ContinuationToken="next"))
    bucket(aws, policy, grants)
    control = aws.one(1, expected)
    assert NAME not in str(control)


def permission(protocol="tcp", start=22, end=22, ipv6=False):
    sources = {"Ipv6Ranges": [{"CidrIpv6": "::/0"}]} if ipv6 else {
        "IpRanges": [{"CidrIp": "0.0.0.0/0"}]}
    if protocol != "-1":
        sources.update(FromPort=start, ToPort=end)
    return dict(sources, IpProtocol=protocol)


@pytest.mark.parametrize("ingress,expected,count", [
    (permission(start=20, end=25), "FAIL", 1),
    (permission("6", 3389, 3389, True), "FAIL", 1),
    (permission("-1", ipv6=True), "FAIL", 2),
    (permission(start=22, end=3389), "FAIL", 2),
    (permission("udp"), "PASS", 0),
    (permission(start=23, end=3388), "PASS", 0),
    (dict(permission(), IpRanges=[{"CidrIp": "10.0.0.0/8"}]), "PASS", 0),
    ({"IpProtocol": "tcp"}, "UNKNOWN", 0),
    (None, "PASS", 0),
])
def test_security_groups(aws, ingress, expected, count):
    group = {"GroupId": "PRIVATE-MARKER", "IpPermissions": [ingress] if ingress else [],
             "IpPermissionsEgress": [permission()]}
    aws.queue("ec2", "describe_security_groups", {"SecurityGroups": [group]})
    findings = aws.one(2, expected)["findings"]
    assert len(findings) == count
    if count:
        assert all(("IPv6" if "Ipv6Ranges" in ingress else "IPv4") in f["summary"]
                   for f in findings)


@pytest.mark.parametrize("item,expected", [
    ({"Encrypted": False}, "FAIL"), ({"Encrypted": True}, "PASS"), ({}, "UNKNOWN")])
def test_ebs(aws, item, expected):
    aws.queue("ec2", "describe_volumes", {"Volumes": [dict(item, VolumeId="v")]})
    aws.one(5, expected)


HOME = "us-west-2"
TRAIL = {"TrailARN": "synthetic-trail", "HomeRegion": REGION, "IsMultiRegionTrail": False}
MULTI = dict(TRAIL, HomeRegion=HOME, IsMultiRegionTrail=True)


@pytest.mark.parametrize("trails,state,expected", [
    ([], None, "FAIL"), ([TRAIL], False, "FAIL"), ([TRAIL], True, "PASS"),
    ([MULTI, MULTI], True, "PASS"), ([dict(TRAIL, HomeRegion=HOME)], None, "FAIL"),
    ([TRAIL], "AccessDenied", "UNKNOWN"), ([TRAIL], {}, "UNKNOWN"),
    ([{}], None, "UNKNOWN"),
])
def test_cloudtrail(aws, trails, state, expected):
    aws.queue("cloudtrail", "describe_trails", {"trailList": trails},
              {"includeShadowTrails": True})
    if state is not None:
        aws.queue("cloudtrail", "get_trail_status",
                  {"IsLogging": state} if type(state) is bool else state,
                  {"Name": TRAIL["TrailARN"]}, trails[0]["HomeRegion"])
    aws.one(6, expected)


def test_one_active_is_enough(aws):
    aws.queue("cloudtrail", "describe_trails",
              {"trailList": [TRAIL, dict(TRAIL, TrailARN="other")]}, {"includeShadowTrails": True})
    for name, response in [("synthetic-trail", "AccessDenied"), ("other", {"IsLogging": True})]:
        aws.queue("cloudtrail", "get_trail_status", response, {"Name": name})
    aws.one(6, "PASS")
