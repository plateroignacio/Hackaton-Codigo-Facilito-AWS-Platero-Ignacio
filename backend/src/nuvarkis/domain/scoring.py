"""weighted-v1. No infrastructure or transport dependencies."""
from decimal import Decimal, ROUND_HALF_UP

WEIGHTS = {"NUV-001": 20, "NUV-002": 20, "NUV-003": 15,
           "NUV-004": 20, "NUV-005": 10, "NUV-006": 15}


def metrics(controls):
    states = {c["ruleId"]: c["status"] for c in controls}
    if len(controls) != len(WEIGHTS) or states.keys() != WEIGHTS.keys():
        raise ValueError("Invalid audit profile")
    if set(states.values()) - {"PASS", "FAIL", "UNKNOWN", "ERROR", "NOT_APPLICABLE"}:
        raise ValueError("Invalid control state")

    def weight(status):
        return sum(WEIGHTS[key] for key, state in states.items() if state == status)

    total = sum(WEIGHTS.values()) - weight("NOT_APPLICABLE")
    passed = weight("PASS")
    evaluated = passed + weight("FAIL")

    def percentage(value):
        ratio = Decimal(100 * value) / total
        return float(ratio.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))

    incomplete = evaluated < total
    status = "PARTIAL" if incomplete else "COMPLETE"
    if set(states.values()) == {"ERROR"}:
        status = "FAILED"
    return dict(scoreVersion="weighted-v1", status=status, provisional=incomplete,
                score=percentage(passed) if evaluated else None,
                coverage=percentage(evaluated) if total else None)
