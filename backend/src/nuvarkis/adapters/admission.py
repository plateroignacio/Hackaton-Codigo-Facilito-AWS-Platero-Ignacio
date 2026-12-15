"""Atomic fixed UTC windows and expiring slots. Never retry an uncertain admission."""
from contextlib import contextmanager
import time
from uuid import uuid4

from botocore.exceptions import ClientError

from nuvarkis.application.contracts import Problem


def category(route):
    if route == "POST /v1/scans":
        return "scan"
    if route.endswith("/assistant"):
        return "assist"
    return "read"


class Admission:
    def __init__(self, client, table, clock=time.time):
        self.client, self.table, self.clock = client, table, clock

    def counter(self, key, limit, now):
        return {"Update": dict(
            TableName=self.table, Key={"PK": {"S": key}},
            UpdateExpression="SET expiresAt = :ttl ADD usesCount :one",
            ConditionExpression="attribute_not_exists(usesCount) OR usesCount < :limit",
            ExpressionAttributeValues={":ttl": {"N": str(now + 172800)},
                                       ":limit": {"N": str(limit)}, ":one": {"N": "1"}})}

    def slot(self, key, token, now):
        return {"Update": dict(
            TableName=self.table, Key={"PK": {"S": key}},
            UpdateExpression="SET expiresAt = :end, leaseId = :id",
            ConditionExpression="attribute_not_exists(leaseId) OR expiresAt <= :now",
            ExpressionAttributeValues={":end": {"N": str(now + 40)}, ":now": {"N": str(now)},
                                       ":id": {"S": token}})}

    def acquire(self, owner, route):
        now, kind = int(self.clock()), category(route)
        post = route.startswith("POST ")
        scope = route if post else "GET"
        items = [
            self.counter(f"minute/{now//60}/{scope}/{owner}", 5 if post else 30, now),
            self.counter(f"day/{now//86400}/{kind}", {"scan": 50, "read": 1000, "assist": 100}[kind], now),
        ]
        for i in range(2 if kind == "scan" else 1):
            token = str(uuid4())
            key = f"slot/{kind}/{i}" if kind != "read" else None
            operations = items + ([self.slot(key, token, now)] if key else [])
            try:
                self.client.transact_write_items(TransactItems=operations, ClientRequestToken=token)
                return key, token
            except ClientError as exc:
                reasons = exc.response.get("CancellationReasons", [])
                codes = [r.get("Code") for r in reasons]
                if (exc.response["Error"]["Code"] != "TransactionCanceledException"
                        or len(codes) != len(operations)
                        or any(c not in ("None", "ConditionalCheckFailed") for c in codes)
                        or "ConditionalCheckFailed" not in codes):
                    raise
                if "ConditionalCheckFailed" in codes[:2]:
                    break
                # Only a confirmed busy first Scan slot permits trying the second.
        raise Problem(429, "RATE_LIMIT")

    @contextmanager
    def reserve(self, owner, route):
        key, token = self.acquire(owner, route)
        try:
            yield
        finally:
            if key:
                try:
                    self.client.update_item(
                        TableName=self.table, Key={"PK": {"S": key}},
                        UpdateExpression="REMOVE leaseId",
                        ConditionExpression="leaseId = :id",
                        ExpressionAttributeValues={":id": {"S": token}})
                except Exception:
                    # A successful write must not be repeated because release failed.
                    print('{"admission":"lease_expiry"}')
