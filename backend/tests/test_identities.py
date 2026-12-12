from datetime import datetime, timezone
import json
from urllib.parse import quote

import pytest

DATE = datetime(2026, 1, 1, tzinfo=timezone.utc)
USER = dict(UserName="synthetic", UserId="S"*16, Arn="synthetic-user-identifier",
            Path="/", CreateDate=DATE)
NAME = {"UserName": USER["UserName"]}
PROFILE = {"LoginProfile": dict(NAME, CreateDate=DATE)}
DEVICE = dict(NAME, SerialNumber="synthetic-device", EnableDate=DATE)
LIST = {"Users": [USER], "IsTruncated": False}


@pytest.mark.parametrize("devices,expected", [
    ([], "FAIL"), ([DEVICE], "PASS"), ("AccessDenied", "UNKNOWN")])
def test_mfa(aws, devices, expected):
    aws.queue("iam", "list_users", LIST)
    aws.queue("iam", "get_login_profile", PROFILE, NAME)
    aws.queue("iam", "list_mfa_devices", {"MFADevices": [], "IsTruncated": True, "Marker": "p"}, NAME)
    aws.queue("iam", "list_mfa_devices", devices if isinstance(devices, str)
              else {"MFADevices": devices, "IsTruncated": False}, dict(NAME, Marker="p"))
    aws.one(3, expected)


@pytest.mark.parametrize("response,confirmation,expected", [
    ("AccessDenied", None, "UNKNOWN"), ("NoSuchEntity", LIST, "NOT_APPLICABLE"),
    ("NoSuchEntity", {"Users": [], "IsTruncated": False}, "UNKNOWN"),
    ({"LoginProfile": {"UserName": "different", "CreateDate": DATE}}, None, "UNKNOWN")])
def test_console(aws, response, confirmation, expected):
    aws.queue("iam", "list_users", LIST)
    aws.queue("iam", "get_login_profile", response, NAME)
    if confirmation:
        aws.queue("iam", "list_users", confirmation)
    aws.one(3, expected)


AUTH = "get_account_authorization_details"
EMPTY = dict(UserDetailList=[], GroupDetailList=[], RoleDetailList=[], Policies=[],
             IsTruncated=False)
ALLOW = dict(Effect="Allow", Action="*", Resource="*")
LIMITED = dict(ALLOW, Action="s3:ListAllMyBuckets")


@pytest.mark.parametrize("statement,expected", [
    (ALLOW, "FAIL"), ([dict(ALLOW, Effect="Deny"), ALLOW], "FAIL"),
    (LIMITED, "PASS"), (dict(ALLOW, Effect="Deny"), "PASS"),
    (dict(ALLOW, Condition={"synthetic": True}), "UNKNOWN"),
    (dict(Effect="Allow", NotAction="synthetic", Resource="*"), "UNKNOWN"),
    (dict(Effect="Allow", Action="*", NotResource="synthetic"), "UNKNOWN"),
    ([LIMITED, dict(ALLOW, Resource="narrow")], "PASS"),
    (None, "UNKNOWN")])
def test_inline_group(aws, statement, expected):
    doc = quote(json.dumps({"Statement": statement}))
    group = dict(GroupId="G"*16, GroupPolicyList=[dict(PolicyName="synthetic", PolicyDocument=doc)],
                 AttachedManagedPolicies=[])
    aws.queue("iam", AUTH, dict(EMPTY, GroupDetailList=[group]))
    aws.one(4, expected)


@pytest.mark.parametrize("version,expected", [("v1", "FAIL"), ("v2", "PASS"), ("v3", "UNKNOWN")])
def test_managed_across_pages(aws, version, expected):
    arn = "synthetic-policy-identifier"
    role = dict(RoleId="R"*16, RolePolicyList=[], AttachedManagedPolicies=[{"PolicyArn": arn}])
    aws.queue("iam", AUTH, dict(EMPTY, RoleDetailList=[role], Marker="more", IsTruncated=True))
    versions = [dict(VersionId=key, Document=json.dumps({"Statement": [statement]}))
                for key, statement in [("v1", dict(ALLOW, Action=["*"], Resource=["*"])),
                                       ("v2", LIMITED)]]
    policy = dict(Arn=arn, DefaultVersionId=version, PolicyVersionList=versions)
    aws.queue("iam", AUTH, dict(EMPTY, Policies=[policy]), {"Marker": "more"})
    aws.one(4, expected)
