import base64
import json
from types import SimpleNamespace
from uuid import UUID

import boto3
from botocore.stub import ANY, Stubber
import pytest

from nuvarkis.adapters.storage import DynamoAudits, MemoryAudits, keys, pack
from nuvarkis.application.audit import Result
from nuvarkis.application.repositories import Cursor
from nuvarkis.application.scans import Scans
from nuvarkis.handlers.authorization import Cognito
from nuvarkis.handlers.http import Api, ROUTES
from nuvarkis.handlers.lambda_api import LocalQuota, lambda_handler
from test_audit import inventory
from test_contracts import validator
from test_scoring import controls

CREATE = "POST /v1/scans"
LIST = "GET /v1/scans"
DETAIL = LIST + "/{id}"
ANALYSIS = CREATE + "/{id}/analysis"
SCOPES = {CREATE: "scans:write", LIST: "scans:read", DETAIL: "scans:read", ANALYSIS: "analysis:write"}
PRIVATE = "PRIVATE-MARKER"


def event(route=CREATE, owner=PRIVATE, scan_id=None, body=None, query=""):
    claims = dict(sub=owner, iss="issuer", client_id="client", token_use="access",
                  scope="nuvarkis/" + SCOPES[route], exp="2000")
    request = {"http": {"method": route.split()[0]}, "timeEpoch": 1000000,
               "authorizer": {"jwt": {"claims": claims}}}
    return {"version": "2.0", "requestContext": request, "routeKey": route,
            "headers": {"authorization": PRIVATE}, "rawQueryString": query,
            "pathParameters": {"id": scan_id} if scan_id else {},
            "body": "{}" if route == CREATE and body is None else body}


@pytest.fixture
def env(aws):
    state = SimpleNamespace(elapsed=0, logs=[], remaining=30000, opened=0)
    state.get_remaining_time_in_millis = lambda: state.remaining
    wall = lambda: 1000 + state.elapsed
    clock = lambda: state.elapsed
    repo = MemoryAudits(Cursor(b"cursor-key"*4, wall))
    state.service = Scans(repo, aws, b"test-reference"*3, clock=clock, wall=wall)

    def factory():
        state.opened += 1
        return state.service

    state.api = Api(Cognito("issuer", "client", "nuvarkis"), factory,
                    lambda *_: True, wall=wall, clock=clock, emit=state.logs.append)

    def call(request, status):
        reply = state.api(request, state)
        assert reply["statusCode"] == status, reply["body"][:150]
        assert reply["headers"]["Cache-Control"] == "no-store"
        value = json.loads(reply["body"])
        log = json.loads(state.logs[-1])
        assert log["status"] == status
        assert PRIVATE not in str(reply) + str(state.logs)
        if status >= 400:
            validator("Error").validate(value)
            assert value["requestId"] == log["requestId"] == reply["headers"]["X-Request-Id"]
        else:
            validator({LIST: "Page", ANALYSIS: "Analysis"}.get(request["routeKey"], "Scan")).validate(value)
        return value

    state.call = call
    return state


def test_routes():
    assert {r: op["security"][0]["Cognito"][0] for r, op in ROUTES.items()} == SCOPES
    for r, op in ROUTES.items():
        assert set(op["responses"]) == {"201" if r == CREATE else "200",
                                         "400", "401", "403", "404", "429", "503"}


@pytest.mark.parametrize("change,status", [
    ({"sub": ""}, 401), ({"iss": "wrong"}, 401), ({"client_id": "wrong"}, 401),
    ({"token_use": "id"}, 401), ({"aud": "unknown"}, 401), ({"exp": "1000"}, 401),
    ({"exp": "NaN"}, 401), ({"scope": "other/scans:write"}, 403),
    ({"scope": "nuvarkis/scans:write-extra"}, 403), ({"scope": "nuvarkis/scans:read"}, 403),
])
def test_denied(env, change, status):
    req = event()
    req["requestContext"]["authorizer"]["jwt"]["claims"].update(change)
    env.call(req, status)
    assert env.opened == 0


@pytest.mark.parametrize("route", SCOPES)
def test_missing_identity(env, route):
    req = event(route)
    del req["requestContext"]["authorizer"]
    env.call(req, 401)
    assert env.opened == 0


@pytest.mark.parametrize("request_event", [
    event(body="{"), event(body='{"owner":"x"}'), event(body='{"role":"x"}'),
    event(body='{"account":"x"}'), event(body="null"), event(body="NaN"),
    event(query="x=1"), event(LIST, query="cursor=a&cursor=b"), event(LIST, query="cursor="),
    event(DETAIL), event(ANALYSIS, scan_id="x", body="{}"),
    event(ANALYSIS, scan_id="x", body='{"findingId":"a","findingId":"b"}'),
    dict(event(body="!!!"), isBase64Encoded=True), event(LIST, body="{}"),
    dict(event(), headers={"content-type": "text/plain"}),
    dict(event(), pathParameters=[]),
])
def test_bad_input(env, request_event):
    env.call(request_event, 400)
    assert env.opened == 0


def test_full_cycle_with_motor(env, aws):
    req = dict(event(), body=base64.b64encode(b"{}").decode(), isBase64Encoded=True)
    inventory(aws, [None]*6)
    scan = env.call(req, 201)
    assert scan["score"] == 0 and scan["coverage"] == 100
    uid = scan["scanId"]
    assert UUID(uid).version == 7
    assert env.call(event(DETAIL, scan_id=uid), 200) == scan
    assert env.call(event(LIST, owner="other"), 200)["items"] == []
    assert env.call(event(DETAIL, "other", uid), 404)["code"] == "NOT_FOUND"
    assert env.call(event(DETAIL, scan_id="missing"), 404)["code"] == "NOT_FOUND"
    finding = scan["controls"][-1]["findings"][0]
    body = json.dumps({"findingId": finding["findingId"]})
    req = event(ANALYSIS, scan_id=uid, body=body)
    assert env.call(req, 200)["source"] == "LOCAL"
    env.call(event(ANALYSIS, "other", uid, body), 404)
    env.call(event(ANALYSIS, scan_id=uid, body='{"findingId":"absent"}'), 404)
    req["requestContext"]["authorizer"]["jwt"]["claims"]["scope"] = "nuvarkis/scans:read"
    env.call(req, 403)
    assert env.call(event(DETAIL, scan_id=uid), 200) == scan

    env.service.engine = lambda *_args, **_kwargs: Result(controls(), frozenset())
    ids = {uid}
    for _ in range(10):
        ids.add(env.call(event(), 201)["scanId"])
    assert len(ids) == 11
    first = env.call(event(LIST), 200)
    query = "cursor=" + first["nextCursor"]
    second = env.call(event(LIST, query=query), 200)
    assert second["nextCursor"] is None
    assert {item["scanId"] for item in first["items"] + second["items"]} == ids
    env.call(event(LIST, owner="other", query=query), 400)


def test_quota(env):
    env.api.quota = lambda *_: False
    env.call(event(), 429)
    assert env.opened == 0
    quota = LocalQuota(clock=lambda: env.elapsed)
    assert all(quota("x", CREATE) for _ in range(5))
    assert not quota("x", CREATE)
    assert quota("other", CREATE)
    env.elapsed = 60
    assert quota("x", CREATE)


@pytest.mark.parametrize("states,status", [(["UNKNOWN"], "PARTIAL"), (["ERROR"]*6, "FAILED")])
def test_partial(env, states, status):
    env.service.engine = lambda *a, **k: Result(controls(*states), frozenset())
    scan = env.call(event(), 201)
    assert scan["status"] == status and scan["provisional"]
    assert env.call(event(LIST), 200)["items"] == [scan]


@pytest.mark.parametrize("problem", ["partial", "missing", "duplicate", "evidence"])
def test_reject_invalid(env, problem):
    rows = controls("FAIL")
    if problem == "missing":
        rows.pop()
    if problem == "duplicate":
        rows[1]["ruleId"] = rows[0]["ruleId"]
    if problem == "evidence":
        del rows[1]["evidenceSummary"]
    env.service.engine = lambda *a, **k: Result(rows, {"NUV-001"} if problem == "partial" else set())
    error = env.call(event(), 503)
    if problem == "partial":
        assert error["code"] == "PARTIAL_INVENTORY"
    assert not env.service.repo.rows


@pytest.mark.parametrize("age,remaining", [(17, 30000), (0, 11000), (26, 30000), (-1, 30000)])
def test_no_budget(env, age, remaining):
    req = event()
    req["requestContext"]["timeEpoch"] -= age * 1000
    env.remaining = remaining
    env.call(req, 503)
    assert not env.service.repo.rows


def test_ran_out(env):
    def engine(*args, seconds, **kwargs):
        assert seconds == 14
        env.elapsed += 22
        return Result(controls(), frozenset())
    env.service.engine = engine
    env.call(event(), 503)
    assert not env.service.repo.rows


def test_uncertain_write(env):
    calls = []
    def write(owner, scan):
        calls.append(scan["scanId"])
        raise TimeoutError(PRIVATE)
    env.service.repo.create = write
    env.service.engine = lambda *a, **k: Result(controls(), frozenset())
    env.call(event(), 503)
    assert len(calls) == 1


def test_invalid_read(env):
    env.service.repo.get = lambda *args: {"invalid": PRIVATE}
    env.call(event(DETAIL, scan_id=PRIVATE), 503)


def test_lambda_motor_and_dynamo(env, aws, monkeypatch):
    client = boto3.Session(region_name="us-east-2").client("dynamodb")
    env.service.repo = DynamoAudits(Cursor(b"test-only"*4), client, "audits")
    for name in ("identity", "service_factory", "clock", "wall", "emit", "quota"):
        monkeypatch.setattr(lambda_handler, name, getattr(env.api, name))
    env.api = lambda_handler
    inventory(aws, [None]*6)
    owner = env.api.identity.authorize(event()["requestContext"], "scans:write", 1000)
    with Stubber(client) as stub:
        stub.add_response("put_item", {}, {"TableName": "audits", "Item": ANY,
                                          "ConditionExpression": "attribute_not_exists(PK)"})
        scan = env.call(event(), 201)
        uid = scan["scanId"]
        stub.add_response("get_item", {"Item": pack(owner, scan)},
                          dict(TableName="audits", Key=keys(owner, uid), ConsistentRead=True))
        assert env.call(event(DETAIL, scan_id=uid), 200) == scan
        stub.assert_no_pending_responses()


def test_late_confirmation(env):
    def late(owner, scan):
        env.elapsed = 26
    env.service.repo.create = late
    env.service.engine = lambda *a, **k: Result(controls(), frozenset())
    assert env.call(event(), 503)["code"] == "WRITE_UNCONFIRMED"
