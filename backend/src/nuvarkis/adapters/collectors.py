"""Only selected fields survive the adapter boundary."""
import json
import re
from urllib.parse import unquote

from .reader import Issue


def buckets(reader):
    for bucket in reader.rows("s3", "list_buckets", "Buckets",
                              BucketRegion=reader.region, MaxBuckets=1000):
        name = bucket.get("Name")
        if not name:
            reader.issues.append(("UNKNOWN", "MISSING_ID"))
            continue
        policy = reader.optional("s3", "get_bucket_policy_status", Bucket=name)
        acl = reader.optional("s3", "get_bucket_acl", Bucket=name)
        yield name, (policy.get("PolicyStatus", {}).get("IsPublic"), acl.get("Grants"))


def groups(reader):
    for group in reader.rows("ec2", "describe_security_groups", "SecurityGroups"):
        yield group.get("GroupId"), group.get("IpPermissions")


def volumes(reader):
    for volume in reader.rows("ec2", "describe_volumes", "Volumes"):
        yield volume.get("VolumeId"), volume.get("Encrypted")


def users(reader):
    absent = {}
    for user in reader.rows("iam", "list_users", "Users"):
        name, uid = user.get("UserName"), user.get("UserId")
        if not name or not uid:
            raise Issue("MISSING_ID")
        profile = reader.optional("iam", "get_login_profile", UserName=name)
        if profile.get("absent"):
            absent[uid] = name
        elif profile.get("LoginProfile", {}).get("UserName") == name:
            try:
                devices = list(reader.rows("iam", "list_mfa_devices", "MFADevices",
                                           UserName=name))
                valid = all(d.get("SerialNumber") and d.get("UserName") == name
                            for d in devices)
                yield uid, bool(devices) if valid else None
            except Issue as exc:
                reader.issues.append((exc.status, exc.reason))
        else:
            reader.issues.append(("UNKNOWN", "PROFILE_UNAVAILABLE"))
    if absent:
        current = {u.get("UserId"): u.get("UserName")
                   for u in reader.rows("iam", "list_users", "Users")}
        if any(current.get(uid) != name for uid, name in absent.items()):
            raise Issue("INVENTORY_CHANGED")


def statements(document):
    if isinstance(document, str):
        try:
            document = json.loads(document if document.lstrip().startswith("{")
                                  else unquote(document))
        except ValueError:
            return [None]
    items = document.get("Statement") if isinstance(document, dict) else None
    return (items or [None]) if isinstance(items, list) else [items]


def identities(reader):
    attached = {}
    pending = []
    try:
        for page in reader.pages("iam", "get_account_authorization_details"):
            kinds = ("User", "Group", "Role")
            if any(kind + "DetailList" not in page for kind in kinds):
                reader.issues.append(("UNKNOWN", "MISSING_INVENTORY"))
            for policy in page.get("Policies", []):
                version = policy.get("DefaultVersionId")
                if version and policy.get("Arn"):
                    for item in policy.get("PolicyVersionList", []):
                        if item.get("VersionId") == version:
                            attached[policy["Arn"]] = statements(item.get("Document"))
            for kind in kinds:
                for entity in page.get(kind + "DetailList", []):
                    uid = entity.get(kind + "Id")
                    inline = entity.get(kind + "PolicyList")
                    managed = entity.get("AttachedManagedPolicies")
                    if inline is None or managed is None:
                        reader.issues.append(("UNKNOWN", "POLICIES_INCOMPLETE"))
                    docs = [s for p in inline or [] for s in statements(p.get("PolicyDocument"))]
                    pending.append((uid, docs, [p.get("PolicyArn") for p in managed or []]))
    except Issue as exc:
        reader.issues.append((exc.status, exc.reason))
    for uid, docs, links in pending:
        for arn in links:
            docs.extend(attached.get(arn, [None]))
        yield uid, docs


def trails(reader):
    response = reader.read("cloudtrail", "describe_trails", includeShadowTrails=True)
    if not isinstance(response.get("trailList"), list):
        raise Issue("MISSING_INVENTORY")
    seen = set()
    for trail in response["trailList"]:
        arn, home = trail.get("TrailARN"), trail.get("HomeRegion")
        if not arn or not home or not re.fullmatch(r"[a-z]{2}(-[a-z]+)+-[0-9]+", home):
            reader.issues.append(("UNKNOWN", "TRAIL_SCOPE"))
            continue
        if home != reader.region:
            if trail.get("IsMultiRegionTrail") is False:
                continue
            if trail.get("IsMultiRegionTrail") is not True:
                reader.issues.append(("UNKNOWN", "TRAIL_SCOPE"))
                continue
        if arn in seen:
            continue
        seen.add(arn)
        status = reader.optional("cloudtrail", "get_trail_status", Name=arn, home=home)
        if status.get("IsLogging") is True:
            yield "regional", True
            return
        if status.get("IsLogging") is not False:
            reader.issues.append(("UNKNOWN", "TRAIL_STATUS"))
    if not reader.issues:
        yield "regional", False
