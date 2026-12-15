"""Only reviewed phrases cross the provider boundary back to the user."""
import json
import threading
import time
from typing import Callable

# Each pair is a compatible risk and impact. Codes are scoped to one rule.
OPTIONS = {
    "NUV-001": ("storage", ("Public grants may expose objects.", "Data could leave the organization."),
                ("Broad bucket access can bypass intended sharing.", "Private content may become readable.")),
    "NUV-002": ("network", ("Public management ports invite login attempts.", "Hosts could be compromised."),
                ("Unrestricted ingress increases exposure.", "Remote services may face unwanted traffic.")),
    "NUV-003": ("identity", ("A password alone may grant console access.", "A stolen password could expose resources."),
                ("Missing MFA weakens sign-in protection.", "Account takeover may disrupt operations.")),
    "NUV-004": ("identity", ("Broad permissions increase the scope of mistakes.", "Unrelated resources could change."),
                ("Global access expands a compromised identity's reach.", "Sensitive data could be exposed.")),
    "NUV-005": ("storage", ("Volume data lacks EBS encryption.", "Copies may retain unencrypted data."),
                ("Unencrypted storage weakens data protection.", "Data handling requirements may be unmet.")),
    "NUV-006": ("logging", ("Regional trail coverage may be missing.", "Investigations may lack event records."),
                ("Logging gaps weaken accountability.", "Incident reconstruction may be incomplete.")),
}
_SLOT = threading.BoundedSemaphore(1)


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError
    return result


class Assistant:
    def __init__(self, select: Callable[[str], str], *, clock=time.monotonic, emit=print):
        self.select, self.clock, self.emit = select, clock, emit

    def __call__(self, rule, severity, deadline):
        if rule not in OPTIONS or severity not in ("CRITICAL", "HIGH", "MEDIUM", "LOW"):
            return None
        category, *pairs = OPTIONS[rule]
        choices = [dict(risk=f"{rule}-r{i}", impact=f"{rule}-i{i}") for i in range(len(pairs))]
        prompt = json.dumps(dict(
            instruction=("Select the best description by index. Copy only the JSON object at the "
                         "same index in allowedResponses. Output exactly two keys: risk and impact. "
                         "No descriptions, extra keys, markdown or commentary."),
            rule=rule, severity=severity, category=category,
            descriptions=pairs, allowedResponses=choices))
        if len(prompt.encode()) > 4096 or deadline - self.clock() < 5 or not _SLOT.acquire(False):
            self.emit('{"assistant":"budget"}')
            return None
        outcome = "rejected"
        try:
            raw = self.select(prompt)
            if not isinstance(raw, str) or len(raw.encode()) > 2048:
                return None
            choice = json.loads(raw, object_pairs_hook=unique)
            index = choices.index(choice)
            outcome = "accepted"
            return " ".join(pairs[index])
        except (ValueError, RecursionError):
            return None
        except Exception:
            outcome = "unavailable"
            return None
        finally:
            _SLOT.release()
            self.emit(json.dumps({"assistant": outcome}))
