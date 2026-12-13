"""Owner-scoped persistence port and authenticated continuation tokens."""
import base64
import binascii
import hmac
import json
import time
from typing import Protocol

from .contracts import Problem, encode


class Audits(Protocol):
    def create(self, owner: str, scan: dict, *, continuity: str | None = None) -> None: ...
    def get(self, owner: str, scan_id: str) -> dict | None: ...
    def get_record(self, owner: str, scan_id: str) -> tuple[dict, str | None] | None: ...
    def list_page(self, owner: str, cursor: str | None) -> dict: ...


class Cursor:
    def __init__(self, key: bytes, clock=time.time):
        if not isinstance(key, bytes) or len(key) < 32:
            raise ValueError("Missing cursor key")
        self.key = key
        self.clock = clock

    def _mac(self, owner, payload):
        return hmac.digest(self.key, encode(["/v1/scans", owner]).encode() + payload, "sha256")

    def issue(self, owner, last):
        payload = encode([1, int(self.clock()) + 900, last]).encode()
        return base64.urlsafe_b64encode(payload + self._mac(owner, payload)).decode().rstrip("=")

    def resume(self, owner, token):
        if token is None:
            return None
        try:
            if not token or len(token) > 2048:
                raise ValueError
            raw = base64.b64decode(token + "=" * (-len(token) % 4), altchars=b"-_", validate=True)
            payload, mac = raw[:-32], raw[-32:]
            if (base64.urlsafe_b64encode(raw).decode().rstrip("=") != token or
                    not hmac.compare_digest(mac, self._mac(owner, payload))):
                raise ValueError
            version, expires, last = json.loads(payload)
            if version != 1 or self.clock() >= expires or not isinstance(last, str) or not last:
                raise ValueError
            return last
        except (ValueError, TypeError, binascii.Error):
            raise Problem(400, "INVALID_CURSOR") from None
