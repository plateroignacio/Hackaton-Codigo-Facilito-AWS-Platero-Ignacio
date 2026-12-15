"""Offline trust-boundary tests. No real keys, JWTs, inventory, or HTTP."""
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from threading import Barrier, Lock
import time
from unittest.mock import Mock

import boto3
from botocore.exceptions import ClientError
from botocore.stub import Stubber, ANY
from cryptography.hazmat.primitives.asymmetric import rsa
import jwt
import pytest

from nuvarkis.adapters.admission import Admission
from nuvarkis.adapters.storage import DynamoAudits, pack
from nuvarkis.application.contracts import Problem
from nuvarkis.application.repositories import Cursor
from nuvarkis.handlers.authorization import Cognito
from nuvarkis.handlers.http import ROUTES
from nuvarkis.handlers.regional import regional, load_key, reserve
from test_contracts import DATA
from test_http import event, CREATE, DETAIL, ANALYSIS, ASSIST, COMPATIBILITY, LIST, env


@pytest.fixture(scope="module")
def signing():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


def gateway(token, key):
    # Exercise the HTTP API issuer/audience contract with an ephemeral RSA public key.
    claims = jwt.decode(token, key, algorithms=["RS256"], issuer="https://issuer.invalid",
                        options={"require": ["iss", "exp", "iat", "sub"], "verify_aud": False})
    if claims.get("aud", claims.get("client_id")) != "client":
        raise jwt.InvalidAudienceError()
    return {"authorizer": {"jwt": {"claims": claims}}}


@pytest.mark.parametrize("change", [
    {}, {"iss": "wrong"}, {"aud": "wrong"}, {"client_id": "other", "aud": "client"},
    {"exp": 1}, {"token_use": "id"}, {"scope": "nuvarkis/scans:read-extra"},
    {"iat": 4102444800}, {"nbf": 4102444800}, {"sub": ""}, {"aud": "client"},
])
def test_signed_access(signing, change):
    now = int(time.time())
    claims = dict(iss="https://issuer.invalid", client_id="client", exp=now+300,
                  iat=now, sub="guest", scope="nuvarkis/scans:read", token_use="access")
    claims.update(change)
    token = jwt.encode(claims, signing, algorithm="RS256")
    auth = Cognito("https://issuer.invalid", "client", "nuvarkis")
    def check():
        return auth.authorize(gateway(token, signing.public_key()), "scans:read", now)
    if change in ({}, {"aud": "client"}):
        assert len(check()) == 64
    else:
        with pytest.raises((jwt.InvalidTokenError, Problem)):
            check()


def test_signature(signing):
    foreign = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    with pytest.raises(jwt.InvalidSignatureError):
        gateway(jwt.encode({}, foreign, algorithm="RS256"), signing.public_key())
    with pytest.raises(jwt.InvalidAlgorithmError):
        gateway(jwt.encode({}, None, algorithm="none"), signing.public_key())


@pytest.mark.parametrize("kind,routes", [
    ("scan", {CREATE}), ("read", {LIST, DETAIL, ANALYSIS, COMPATIBILITY}), ("assist", {ASSIST})])
def test_handlers(env, kind, routes):
    api = regional(kind)
    assert api.routes == routes
    for route in ROUTES.keys() - routes:
        assert api(event(route), env)["statusCode"] == 404
    api.identity = env.api.identity
    api.wall = env.api.wall
    api.clock = env.api.clock
    api.service_factory = Mock()
    api.reserve = Mock(side_effect=RuntimeError("offline"))
    request = event(next(iter(routes)), scan_id="abc", body='{"findingId":"f"}')
    if kind == "read":
        request = event(LIST)
    if kind == "scan":
        request = event(CREATE)
    assert api(request, env)["statusCode"] == 503
    api.service_factory.assert_not_called()
    api.reserve.assert_called_once()


def test_off_by_default(monkeypatch):
    monkeypatch.delenv("NUVARKIS_SCAN_ENABLED", raising=False)
    with pytest.raises(Problem):
        reserve("x", CREATE)


def test_parameter():
    session = Mock()
    param = dict(Name="/test/cursor", Type="SecureString", Version=2, Value="ab"*32)
    session.client.return_value.get_parameter.return_value = {"Parameter": param}
    assert load_key(session, "/test/cursor:2", "read") == bytes.fromhex("ab"*32)
    session.client.return_value.get_parameter.assert_called_once_with(Name="/test/cursor:2", WithDecryption=True)
    with pytest.raises(ValueError):
        load_key(session, "/test/cursor:1", "read")
    with pytest.raises(ValueError):
        load_key(session, "/test/cursor:2", "scan")
    param["Type"] = "String"
    with pytest.raises(ValueError):
        load_key(session, "/test/cursor:2", "read")


class AtomicStore:
    """Minimal transactional double for counters and leases across independent callers."""
    def __init__(self):
        self.lock = Lock()
        self.rows = {}

    def transact_write_items(self, TransactItems, ClientRequestToken):
        with self.lock:
            staged = {}
            errors = []
            for item in TransactItems:
                update = item["Update"]
                pk = update["Key"]["PK"]["S"]
                v = update["ExpressionAttributeValues"]
                if ":limit" in v:
                    count = self.rows.get(pk, 0)
                    blocked = count >= int(v[":limit"]["N"])
                    staged[pk] = count + 1
                    assert "usesCount < :limit" in update["ConditionExpression"]
                else:
                    assert "expiresAt <= :now" in update["ConditionExpression"]
                    blocked = pk in self.rows and self.rows[pk][1] > int(v[":now"]["N"])
                    staged[pk] = (ClientRequestToken, int(v[":end"]["N"]))
                errors.append({"Code": "ConditionalCheckFailed" if blocked else "None"})
            if any(e["Code"] != "None" for e in errors):
                raise ClientError({"Error": {"Code": "TransactionCanceledException"},
                                   "CancellationReasons": errors}, "TransactWriteItems")
            self.rows.update(staged)

    def update_item(self, Key, ExpressionAttributeValues, ConditionExpression, **kwargs):
        with self.lock:
            pk = Key["PK"]["S"]
            assert ConditionExpression == "leaseId = :id"
            if self.rows[pk][0] == ExpressionAttributeValues[":id"]["S"]:
                del self.rows[pk]


def test_race_and_lease_expiration():
    store = AtomicStore()
    gate = Barrier(8)
    def take(i):
        gate.wait()
        try:
            return Admission(store, "limits", lambda: 10).acquire(str(i), ASSIST)
        except Problem as exc:
            assert exc.status == 429
    with ThreadPoolExecutor(8) as pool:
        assert sum(bool(x) for x in pool.map(take, range(8))) == 1
    with Admission(store, "limits", lambda: 51).reserve("other", ASSIST):
        assert store.rows["day/0/assist"] == 2
    assert "slot/assist/0" not in store.rows


def test_shared_windows():
    store = AtomicStore()
    q = Admission(store, "quota", lambda: 0)
    with q.reserve("a", CREATE), q.reserve("a", CREATE):
        with pytest.raises(Problem):
            q.acquire("b", CREATE)
    for _ in range(3):
        with q.reserve("a", CREATE):
            pass
    with pytest.raises(Problem):
        q.acquire("a", CREATE)
    with q.reserve("b", CREATE):
        pass
    with Admission(store, "quota", lambda: 61).reserve("a", CREATE):
        pass
    for _ in range(30):
        q.acquire("a", LIST)
    with pytest.raises(Problem):
        q.acquire("a", DETAIL)
    store.rows["day/0/assist"] = 100
    with pytest.raises(Problem):
        q.acquire("c", ASSIST)
    assert "slot/assist/0" not in store.rows
    assert Admission(store, "quota", lambda: 86400).acquire("c", ASSIST)


def test_stubber_and_ttl():
    client = boto3.client("dynamodb", region_name="us-east-2")
    with Stubber(client) as stub:
        stub.add_response("transact_write_items", {}, dict(TransactItems=ANY, ClientRequestToken=ANY))
        stub.add_response("update_item", {})
        with Admission(client, "quota").reserve("owner", ASSIST):
            pass
        scan = deepcopy(DATA["base"])
        row = pack("owner", scan)
        row["expiresAt"] = {"N": str(30*86400)}
        repo = DynamoAudits(Cursor(b"x"*32), client, "audits", clock=lambda: 0, retention_days=30)
        stub.add_response("put_item", {}, dict(TableName="audits", Item=row, ConditionExpression="attribute_not_exists(PK)"))
        repo.create("owner", scan)
        repo.clock = lambda: 30*86400
        stub.add_response("get_item", {"Item": row})
        assert repo.get("owner", scan["scanId"]) is None
        stub.add_response("query", {"Items": [row]})
        assert not repo.list_page("owner")["items"]
        stub.assert_no_pending_responses()
