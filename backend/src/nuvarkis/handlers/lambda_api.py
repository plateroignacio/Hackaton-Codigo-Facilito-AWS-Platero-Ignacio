"""Private Lambda entry point. Only API Gateway with a verified JWT may invoke it."""
from functools import cache
import os
import time

import boto3
from botocore.config import Config

from nuvarkis.adapters.storage import DynamoAudits
from nuvarkis.application.repositories import Cursor
from nuvarkis.application.scans import Scans
from nuvarkis.adapters.bedrock import configured
from .authorization import Cognito
from .http import Api


@cache
def services():
    # Provided by trusted runtime configuration, never in the event or browser.
    key = bytes.fromhex(os.environ["NUVARKIS_REFERENCE_KEY"])
    cursor_key = bytes.fromhex(os.environ["NUVARKIS_CURSOR_KEY"])
    if key == cursor_key or len(key) < 32:
        raise ValueError("Invalid key configuration")
    cursor = Cursor(cursor_key)
    session = boto3.Session(region_name="us-east-2")
    config = Config(connect_timeout=1, read_timeout=1, retries={"total_max_attempts": 1},
                    ignore_configured_endpoint_urls=True)
    db = session.client("dynamodb", config=config)
    return Scans(DynamoAudits(cursor, db, os.environ["NUVARKIS_TABLE"]), session, key,
                 assistant=configured(session, os.environ),
                 target_binding=os.getenv("NUVARKIS_TARGET_BINDING"))


class LocalQuota:
    """Per warm execution environment. Not a distributed rate limit."""
    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.window = None
        self.counts = {}

    def __call__(self, owner, route):
        if route == "GET /v1/scans/{id}/compatibility":
            limit = 30
        elif route.startswith("POST "):
            limit = 5
        else:
            return True
        window = int(self.clock() // 60)
        if window != self.window:
            self.counts.clear()
            self.window = window
        key = owner, route
        self.counts[key] = self.counts.get(key, 0) + 1
        return self.counts[key] <= limit


lambda_handler = Api(Cognito(os.getenv("NUVARKIS_ISSUER"), os.getenv("NUVARKIS_CLIENT"),
                             os.getenv("NUVARKIS_RESOURCE"), os.getenv("NUVARKIS_AUDIENCE")),
                     services, LocalQuota())
