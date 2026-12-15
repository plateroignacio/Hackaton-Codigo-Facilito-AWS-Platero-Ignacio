"""Alias-specific HTTP APIs. Only call AWS after trusted gateway authorization."""
from functools import cache
import os

import boto3
from botocore.config import Config

from nuvarkis.adapters.admission import Admission, category
from nuvarkis.adapters.bedrock import configured
from nuvarkis.adapters.storage import DynamoAudits
from nuvarkis.application.contracts import Problem
from nuvarkis.application.repositories import Cursor
from nuvarkis.application.scans import Scans
from .authorization import Cognito
from .http import Api, ROUTES

CONFIG = Config(connect_timeout=1, read_timeout=1, retries={"total_max_attempts": 1},
                ignore_configured_endpoint_urls=True)


@cache
def clients():
    session = boto3.Session(region_name="us-east-2")
    return session, session.client("dynamodb", config=CONFIG)


def load_key(session, parameter, kind):
    name, version = parameter.rsplit(":", 1)
    expected = "reference" if kind == "scan" else "cursor"
    if not name.endswith("/" + expected) or int(version) < 1:
        raise ValueError("Invalid parameter")
    result = session.client("ssm", config=CONFIG).get_parameter(Name=parameter, WithDecryption=True)["Parameter"]
    if result["Type"] != "SecureString" or result["Version"] != int(version) or result["Name"] != name:
        raise ValueError("Unexpected parameter")
    key = bytes.fromhex(result["Value"])
    if len(key) < 32:
        raise ValueError("Invalid key")
    return key


@cache
def services(kind):
    session, db = clients()
    key = None if kind == "assist" else load_key(session, os.environ["NUVARKIS_KEY_PARAMETER"], kind)
    cursor = Cursor(key) if kind == "read" else None
    repo = DynamoAudits(cursor, db, os.environ["NUVARKIS_TABLE"], retention_days=30)
    return Scans(repo, session if kind == "scan" else None, key if kind == "scan" else None,
                 assistant=configured(session, os.environ) if kind == "assist" else None,
                 target_binding=os.getenv("NUVARKIS_TARGET_BINDING") if kind == "scan" else None)


def reserve(owner, route):
    if category(route) == "scan" and os.getenv("NUVARKIS_SCAN_ENABLED") != "true":
        raise Problem(503, "UNAVAILABLE")
    return Admission(clients()[1], os.environ["NUVARKIS_QUOTA_TABLE"]).reserve(owner, route)


def regional(kind):
    identity = Cognito(os.getenv("NUVARKIS_ISSUER"), os.getenv("NUVARKIS_CLIENT"), "nuvarkis")
    return Api(identity, lambda: services(kind), lambda *_: True, reserve=reserve,
               routes=frozenset(r for r in ROUTES if category(r) == kind))
