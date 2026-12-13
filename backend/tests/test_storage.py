from copy import deepcopy
from uuid import uuid4
import boto3
import pytest
from botocore.stub import Stubber

from nuvarkis.adapters.storage import DynamoAudits, MemoryAudits, keys, pack
from nuvarkis.application.contracts import Problem
from nuvarkis.application.continuity import compatibility, marker
from nuvarkis.application.repositories import Cursor
from nuvarkis.application.scans import Scans
from test_contracts import DATA


@pytest.fixture(params=["memory", "dynamo"])
def storage(request):
    cursor = Cursor(b"cursor-fixture"*3)
    if request.param == "memory":
        yield MemoryAudits(cursor), None
    else:
        client = boto3.Session(region_name="us-east-2").client("dynamodb")
        with Stubber(client) as stub:
            yield DynamoAudits(cursor, client, "audits"), stub
            stub.assert_no_pending_responses()


def add(repo, stub, owner, scan, collision=False):
    if stub:
        params = dict(TableName="audits", Item=pack(owner, scan),
                      ConditionExpression="attribute_not_exists(PK)")
        if collision:
            stub.add_client_error("put_item", "ConditionalCheckFailedException", expected_params=params)
        else:
            stub.add_response("put_item", {}, params)
    repo.create(owner, scan)


def query(stub, owner, scans, last=None, more=False):
    if stub:
        params = dict(TableName="audits", KeyConditionExpression="PK = :owner",
                      ExpressionAttributeValues={":owner": {"S": owner}},
                      ConsistentRead=True, ScanIndexForward=False, Limit=10)
        if last:
            params["ExclusiveStartKey"] = keys(owner, last)
        result = {"Items": [pack(owner, scan) for scan in scans]}
        if more:
            result["LastEvaluatedKey"] = keys(owner, scans[-1]["scanId"])
        stub.add_response("query", result, params)


def test_owner_and_conditional_create(storage):
    repo, stub = storage
    scan = deepcopy(DATA["base"])
    other = dict(scan, rulesVersion="different")
    add(repo, stub, "a", scan)
    add(repo, stub, "b", other)
    with pytest.raises(Problem, match="WRITE_CONFLICT"):
        add(repo, stub, "a", other, True)
    for owner, expected in [("a", scan), ("b", other), ("c", None)]:
        if stub:
            stub.add_response("get_item", {"Item": pack(owner, expected)} if expected else {},
                              dict(TableName="audits", Key=keys(owner, scan["scanId"]), ConsistentRead=True))
        assert repo.get(owner, scan["scanId"]) == expected
    query(stub, "a", [scan])
    page = repo.list_page("a")
    assert page == dict(items=[scan], nextCursor=None)
    page["items"][0]["rulesVersion"] = "edited"
    query(stub, "a", [scan])
    assert repo.list_page("a")["items"] == [scan]


@pytest.mark.parametrize("large", [True, False])
def test_paging(storage, large):
    repo, stub = storage
    scans = [dict(DATA["base"], scanId=f"{i:02}", rulesVersion="x"*(280000 if large else 1))
             for i in reversed(range(3 if large else 11))]
    for scan in scans:
        add(repo, stub, "a", scan)
    query(stub, "a", scans[:10], more=not large)
    first = repo.list_page("a")
    n = 2 if large else 10
    assert first["items"] == scans[:n]
    token = first["nextCursor"]
    assert token
    for owner, value in [("b", token), ("a", "x"+token), ("a", "%%%")]:
        with pytest.raises(Problem, match="INVALID_CURSOR"):
            repo.list_page(owner, value)
    query(stub, "a", scans[n:], scans[n-1]["scanId"])
    assert repo.list_page("a", token) == dict(items=scans[n:], nextCursor=None)
    repo.cursor.clock = lambda: 9999999999
    with pytest.raises(Problem, match="INVALID_CURSOR"):
        repo.list_page("a", token)


def test_too_large(storage):
    repo, _ = storage
    with pytest.raises(Problem, match="ITEM_LIMIT"):
        repo.create("a", dict(DATA["base"], rulesVersion="x"*360000))


def test_marker_is_private_and_cost_is_bounded(storage):
    repo, stub = storage
    key = b"fixture-only" * 3
    service = Scans(repo, None, key)
    uid = str(uuid4())
    proof = marker(key, "a", uid)
    assert proof and proof != marker(key, "b", uid)
    scans = [dict(DATA["base"], scanId=str(i), rulesVersion="c02-v1", scoreVersion="weighted-v1",
                  createdAt=f"2026-12-12T12:00:0{i}Z") for i in (1, 2)]
    items = [pack("a", scan, proof) for scan in scans]
    for item, scan in zip(items, scans):
        if stub:
            stub.add_response("put_item", {}, {
                "TableName": "audits", "Item": item,
                "ConditionExpression": "attribute_not_exists(PK)",
            })
        repo.create("a", scan, continuity=proof)

    # Stubber rejects any extra reads, writes, index scans or foreign partition.
    if stub:
        stub.add_response("query", {"Items": items[::-1]}, {
            "TableName": "audits", "KeyConditionExpression": "PK = :owner",
            "ExpressionAttributeValues": {":owner": {"S": "a"}},
            "ConsistentRead": True, "ScanIndexForward": False, "Limit": 10,
        })
        for item in items:
            stub.add_response("get_item", {"Item": item}, {
                "TableName": "audits", "ConsistentRead": True,
                "Key": keys("a", item["SK"]["S"]),
            })
    assert service.page("a", None) == dict(items=scans[::-1], nextCursor=None)
    assert service.compare("a", "1", "2") == dict(
        baselineId="1", currentId="2", status="COMPATIBLE")


def test_marker_counts_towards_item_limit(monkeypatch):
    from nuvarkis.adapters import storage

    scan = DATA["base"]
    item = pack("a", scan)
    size = 100 + sum(len(k) + len(v["S"].encode()) for k, v in item.items())
    proof = marker(b"test" * 8, "a", str(uuid4()))
    marked_size = size + len("continuity") + len(proof)
    monkeypatch.setattr(storage, "MAX_ITEM", marked_size)
    assert pack("a", scan, proof)["continuity"] == {"S": proof}
    monkeypatch.setattr(storage, "MAX_ITEM", marked_size - 1)
    assert pack("a", scan) == item
    with pytest.raises(Problem, match="ITEM_LIMIT"):
        pack("a", scan, proof)


@pytest.mark.parametrize("binding", [None, "", "unknown", "00000000-0000-0000-0000-000000000000"])
def test_missing_or_invalid_binding_does_not_assert_continuity(binding):
    assert marker(b"test" * 8, "a", binding) is None


def test_profiles_and_missing_continuity():
    first = dict(DATA["base"], scanId="first", rulesVersion="c02-v1", scoreVersion="weighted-v1",
                 scope=dict(region="us-east-2", exclusions=["one", "two"]))
    second = dict(first, scanId="second", createdAt="2026-12-12T13:00:00Z",
                  scope=dict(region="us-east-2", exclusions=["two", "one"]))
    proof = marker(b"test" * 8, "a", str(uuid4()))
    assert compatibility((first, proof), (second, proof)) == "COMPATIBLE"
    for missing in [None, "", "v1:broken", "v2:unknown"]:
        assert compatibility((first, missing), (second, missing)) == "UNVERIFIED"
    for incompatible in (dict(scope=dict(region="us-west-1", exclusions=["one", "two"])),
                         dict(scope=dict(region="us-east-2", exclusions=["one"])),
                         dict(scoreVersion="unsupported"), dict(rulesVersion="unsupported"),
                         dict(createdAt=first["createdAt"])):
        assert compatibility((first, proof), (second | incompatible, proof)) == "INCOMPATIBLE"
