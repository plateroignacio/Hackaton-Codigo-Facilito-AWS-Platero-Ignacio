"""Private, in-process audit. Never produces a scored Scan or performs remediation."""
from collections.abc import Callable
from dataclasses import dataclass, field
import hmac
import json

from botocore.exceptions import StubResponseError

from nuvarkis.adapters import collectors
from nuvarkis.adapters.reader import Issue, Reader
from nuvarkis.domain import rules


@dataclass(frozen=True)
class Rule:
    id: str
    kind: str
    severity: str
    collect: Callable
    evaluate: Callable
    version: int = 1


MVP = (
    Rule("NUV-001", "S3", "HIGH", collectors.buckets, rules.bucket),
    Rule("NUV-002", "SG", "HIGH", collectors.groups, rules.ingress),
    Rule("NUV-003", "IAM_USER", "HIGH", collectors.users,
         rules.required_flag("Perfil de consola sin MFA asignado")),
    Rule("NUV-004", "IAM_IDENTITY", "CRITICAL", collectors.identities, rules.administrative),
    Rule("NUV-005", "EBS", "MEDIUM", collectors.volumes,
         rules.required_flag("Volumen sin cifrar")),
    Rule("NUV-006", "TRAIL", "HIGH", collectors.trails,
         rules.required_flag("Sin trail activo para la región")),
)


@dataclass(frozen=True)
class Context:
    owner: str = field(repr=False)
    region: str
    reference_key: bytes = field(repr=False)

    def reference(self, *parts):
        payload = json.dumps([self.owner, *parts], separators=(",", ":")).encode()
        return hmac.digest(self.reference_key, payload, "sha256").hex()


@dataclass(frozen=True)
class Result:
    controls: list[dict]
    incomplete: frozenset[str]

    def for_scan(self):
        if any(c["ruleId"] in self.incomplete and c["status"] == "FAIL"
               for c in self.controls):
            raise ValueError("PARTIAL_INVENTORY")
        if [c["ruleId"] for c in self.controls] != [r.id for r in MVP]:
            raise ValueError("Unsupported v1 profile")
        return self.controls


def _control(reader, context, rule):
    reader.issues.clear()
    scope = "global" if rule.kind.startswith("IAM_") else context.region
    resources, findings = set(), {}
    active = False
    try:
        for identifier, data in rule.collect(reader):
            if not identifier:
                reader.issues.append(("UNKNOWN", "MISSING_ID"))
                continue
            ref = context.reference(rule.kind, scope, identifier)
            decision = rule.evaluate(data)
            resources.add(ref)
            if rule.kind == "TRAIL" and data is True and not decision.uncertain:
                active = True
            if decision.uncertain:
                reader.issues.append(("UNKNOWN", "INSUFFICIENT_EVIDENCE"))
            for fact in decision.facts:
                key = context.reference(rule.id, ref, fact)
                findings[key] = dict(findingId=key, resourceRef=ref, severity=rule.severity,
                                     summary=f"{scope} · {fact}", remediationId=rule.id)
    except (AssertionError, StubResponseError):
        raise
    except Issue as exc:
        reader.issues.append((exc.status, exc.reason))
    except Exception:
        # Never forward an SDK message, policy, identifier or token.
        reader.issues.append(("ERROR", "INTERNAL"))

    incomplete = bool(reader.issues and not active)
    if findings:
        status, reason = "FAIL", "PARTIAL_INVENTORY" if incomplete else "VIOLATION"
    elif incomplete:
        # ERROR takes priority over UNKNOWN when multiple observations failed.
        status, reason = min(reader.issues, key=lambda issue: (issue[0] != "ERROR", issue[1]))
    elif resources:
        status, reason = "PASS", "VERIFIED"
    else:
        status, reason = "NOT_APPLICABLE", "EMPTY_SCOPE"
    control = dict(ruleId=rule.id, status=status, reasonCode=reason,
                   evidenceSummary=f"{scope} · {rule.kind} · {len(resources)} comprobados · {reason}",
                   findings=[findings[k] for k in sorted(findings)])
    return control, incomplete


def audit(session, context: Context, *, mode="private", profile=MVP, **timing):
    """Inputs are supplied by the trusted application, never by a request body."""
    if mode != "private" or context.region != "us-east-2":
        raise ValueError("Outside private MVP scope")
    if not context.owner or not isinstance(context.reference_key, bytes) or len(context.reference_key) < 32:
        raise ValueError("Missing private reference context")
    registry = sorted(profile, key=lambda rule: rule.id)
    if len({r.id for r in registry}) != len(registry):
        raise ValueError("Duplicate rule")
    reader = Reader(session, context.region, **timing)
    controls, incomplete = [], set()
    for rule in registry:
        control, partial = _control(reader, context, rule)
        controls.append(control)
        if partial:
            incomplete.add(rule.id)
    return Result(controls, frozenset(incomplete))
