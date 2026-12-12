"""Block transport even if a test accidentally constructs a non-stubbed client."""
import socket

import boto3
from botocore.httpsession import URLLib3Session
from botocore.stub import Stubber
import pytest

from nuvarkis.application.audit import Context, MVP, audit

REGION = "us-east-2"
CTX = Context("synthetic-owner", REGION, b"test-only-" * 4)


def offline(*args, **kwargs):
    raise AssertionError("Network disabled in tests")


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "fixture")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "fixture")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "fixture")
    monkeypatch.setenv("AWS_EC2_METADATA_DISABLED", "true")
    monkeypatch.setattr(URLLib3Session, "send", offline)
    monkeypatch.setattr(socket.socket, "connect", offline)
    monkeypatch.setattr(socket, "getaddrinfo", offline)


@pytest.fixture(scope="session")
def clients():
    session = boto3.Session(aws_access_key_id="fixture", aws_secret_access_key="fixture",
                            aws_session_token="fixture", region_name=REGION)
    return {(service, region): session.client(service, region_name=region)
            for service, region in [("iam", REGION), ("s3", REGION), ("ec2", REGION),
                                    ("cloudtrail", REGION), ("cloudtrail", "us-west-2")]}


class Harness:
    def __init__(self, clients):
        self.clients = clients
        self.stubs = {}
        self.opened = []

    def client(self, service, region_name, config):
        assert config.retries["total_max_attempts"] == 1
        key = service, region_name
        self.opened.append(key)
        assert key in self.stubs, "Unexpected service"
        return self.clients[key]

    def queue(self, service, method, response, params=None, region=REGION):
        key = service, region
        if key not in self.stubs:
            self.stubs[key] = Stubber(self.clients[key])
            self.stubs[key].activate()
        stub = self.stubs[key]
        if isinstance(response, str):
            stub.add_client_error(method, response, "PRIVATE-MARKER", expected_params=params or {},
                                  http_status_code=503 if response == "ServiceUnavailable" else 400)
        else:
            stub.add_response(method, response, params or {})

    def one(self, number, expected, **opts):
        from nuvarkis.domain.rules import RECOMMENDATIONS
        from test_contracts import validator
        rule = MVP[number - 1]
        result = audit(self, CTX, profile=[rule], **opts)
        control, = result.controls
        validator("Control").validate(control)
        assert control["status"] == expected, control
        assert bool(control["findings"]) == (expected == "FAIL")
        for finding in control["findings"]:
            assert finding["severity"] == ("CRITICAL" if number == 4 else "MEDIUM" if number == 5 else "HIGH")
            recommendation = RECOMMENDATIONS[finding["remediationId"]]
            assert recommendation.action and recommendation.verify
        return control


@pytest.fixture
def aws(clients):
    harness = Harness(clients)
    yield harness
    for stub in harness.stubs.values():
        stub.deactivate()
    for stub in harness.stubs.values():
        stub.assert_no_pending_responses()
