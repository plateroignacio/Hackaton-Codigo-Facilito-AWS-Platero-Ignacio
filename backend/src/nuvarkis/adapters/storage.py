"""One immutable Scan per item. No cross-partition operations."""
import json
import time
from threading import Lock

from botocore.exceptions import ClientError

from nuvarkis.application.contracts import Problem, checked, encode

MAX_ITEM = 350 * 1024
MAX_PAGE = 800 * 1024
LIMIT = 10


def keys(owner, scan_id):
    if not owner or not scan_id:
        raise ValueError("Missing key")
    return {"PK": {"S": owner}, "SK": {"S": scan_id}}


def pack(owner, scan, continuity=None):
    checked("Scan", scan)
    item = dict(keys(owner, scan["scanId"]), payload={"S": encode(scan)})
    if continuity is not None:
        item["continuity"] = {"S": continuity}
    # Conservative allowance includes attribute names and item overhead.
    size = 100 + sum(len(k) + len(v["S"].encode()) for k, v in item.items())
    if size > MAX_ITEM:
        raise Problem(503, "ITEM_LIMIT")
    return item


def unpack(owner, item, expected=None):
    if item["PK"]["S"] != owner:
        raise ValueError("Partition mismatch")
    scan = checked("Scan", json.loads(item["payload"]["S"]))
    if scan["scanId"] != item["SK"]["S"] or (expected and scan["scanId"] != expected):
        raise ValueError("Item mismatch")
    return scan


class Pages:
    def __init__(self, cursor):
        self.cursor = cursor

    def visible(self, item):
        return True

    def get_record(self, owner, scan_id):
        item = self._read(owner, scan_id)
        if item is None:
            return None
        return unpack(owner, item, scan_id), item.get("continuity", {}).get("S")

    def get(self, owner, scan_id):
        record = self.get_record(owner, scan_id)
        return record[0] if record is not None else None

    def list_page(self, owner, cursor=None):
        if not owner:
            raise ValueError("Missing owner")
        after = self.cursor.resume(owner, cursor)
        rows, more = self._query(owner, after)
        items = []
        token = None
        for index, row in enumerate(rows):
            scan = unpack(owner, row)
            if after is not None and scan["scanId"] >= after:
                raise ValueError("Out of order page")
            next_token = (self.cursor.issue(owner, scan["scanId"])
                          if more or index + 1 < len(rows) else None)
            if not self.visible(row):
                after, token = scan["scanId"], next_token
                continue
            candidate = dict(items=items + [scan], nextCursor=next_token)
            if len(encode(candidate).encode()) > MAX_PAGE:
                if not items:
                    raise Problem(503, "PAGE_LIMIT")
                break
            items.append(scan)
            after, token = scan["scanId"], next_token
        if more and not rows:
            raise Problem(503, "INVALID_PAGE")
        return dict(items=items, nextCursor=token)


class MemoryAudits(Pages):
    def __init__(self, cursor):
        super().__init__(cursor)
        self.rows = {}
        self.lock = Lock()

    def create(self, owner, scan, *, continuity=None):
        item = pack(owner, scan, continuity)
        with self.lock:
            partition = self.rows.setdefault(owner, {})
            if scan["scanId"] in partition:
                raise Problem(503, "WRITE_CONFLICT")
            partition[scan["scanId"]] = item

    def _read(self, owner, scan_id):
        keys(owner, scan_id)
        with self.lock:
            return self.rows.get(owner, {}).get(scan_id)

    def _query(self, owner, after):
        with self.lock:
            partition = self.rows.get(owner, {})
            ids = sorted((k for k in partition if after is None or k < after), reverse=True)
            return [partition[k] for k in ids[:LIMIT]], len(ids) > LIMIT


class DynamoAudits(Pages):
    def __init__(self, cursor, client, table, *, retention_days=None, clock=time.time):
        self.retention_days, self.clock = retention_days, clock
        super().__init__(cursor)
        self.client, self.table = client, table

    def create(self, owner, scan, *, continuity=None):
        item = pack(owner, scan, continuity)
        if self.retention_days:
            item["expiresAt"] = {"N": str(int(self.clock()) + 86400 * self.retention_days)}
            if sum(len(k) + len(next(iter(v.values())).encode()) for k, v in item.items()) + 100 > MAX_ITEM:
                raise Problem(503, "ITEM_LIMIT")
        try:
            self.client.put_item(TableName=self.table, Item=item,
                                 ConditionExpression="attribute_not_exists(PK)")
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise Problem(503, "WRITE_CONFLICT") from None
            raise

    def _read(self, owner, scan_id):
        result = self.client.get_item(TableName=self.table, Key=keys(owner, scan_id),
                                      ConsistentRead=True)
        item = result.get("Item")
        return item if item and self.visible(item) else None

    def visible(self, item):
        return "expiresAt" not in item or int(item["expiresAt"]["N"]) > self.clock()

    def _query(self, owner, after):
        params = dict(TableName=self.table, KeyConditionExpression="PK = :owner",
                      ExpressionAttributeValues={":owner": {"S": owner}},
                      ConsistentRead=True, ScanIndexForward=False, Limit=LIMIT)
        if after is not None:
            params["ExclusiveStartKey"] = keys(owner, after)
        response = self.client.query(**params)
        rows = response["Items"]
        end = response.get("LastEvaluatedKey")
        if end and (not rows or end != keys(owner, rows[-1]["SK"]["S"])):
            raise ValueError("Invalid continuation")
        return rows, bool(end)
