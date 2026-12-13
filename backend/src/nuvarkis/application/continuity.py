"""Private reference namespace. Never include its marker in public Scan or Page."""
from datetime import datetime
import hmac
import re
from uuid import UUID

from .contracts import encode


def marker(key: bytes, owner: str, binding: str | None) -> str | None:
    """Binding comes exclusively from the trusted deployment, never the caller."""
    if not binding or len(key) < 32:
        return None
    try:
        target = UUID(binding)
    except ValueError:
        return None
    if target.version != 4 or str(target) != binding:
        return None
    # Separate from the audit engine's JSON HMACs. Bump when fact encoding changes.
    data = b"nuvarkis/continuity/v1\x00" + encode([owner, binding, "facts-v1"]).encode()
    return "v1:" + hmac.digest(key, data, "sha256").hex()


def compatibility(baseline, current):
    """Check identity continuity. Coverage still gates conclusions in the UI."""
    before, left = baseline
    after, right = current
    if datetime.fromisoformat(before["createdAt"]) >= datetime.fromisoformat(after["createdAt"]):
        return "INCOMPATIBLE"
    for scan in (before, after):
        if (scan["schemaVersion"], scan["rulesVersion"], scan["scoreVersion"]) != (
                1, "c02-v1", "weighted-v1"):
            return "INCOMPATIBLE"
    a, b = before["scope"], after["scope"]
    if (a["region"] != b["region"] or set(a["exclusions"]) != set(b["exclusions"])
            or {c["ruleId"] for c in before["controls"]} != {c["ruleId"] for c in after["controls"]}):
        return "INCOMPATIBLE"
    if not all(isinstance(m, str) and re.fullmatch(r"v1:[0-9a-f]{64}", m) for m in (left, right)):
        return "UNVERIFIED"
    return "COMPATIBLE" if hmac.compare_digest(left, right) else "INCOMPATIBLE"
