"""Use cases. A successful creation always corresponds to a confirmed write."""
from datetime import datetime, timezone
import time
from uuid import uuid7

from nuvarkis.domain.rules import RECOMMENDATIONS
from nuvarkis.domain.scoring import metrics
from .audit import Context, Result, audit
from .contracts import Problem, checked
from .continuity import compatibility, marker
from .repositories import Audits


def assemble(result: Result, scan_id, created):
    try:
        controls = result.for_scan()
    except ValueError as exc:
        if str(exc) == "PARTIAL_INVENTORY":
            raise Problem(503, "PARTIAL_INVENTORY") from None
        raise
    for c in controls:
        checked("Control", c)
        if c["reasonCode"] == "PARTIAL_INVENTORY":
            raise Problem(503, "PARTIAL_INVENTORY")
        if c["ruleId"] in result.incomplete and c["status"] not in ("UNKNOWN", "ERROR"):
            raise ValueError("Incomplete evidence")
        if any(f["remediationId"] != c["ruleId"] or f["remediationId"] not in RECOMMENDATIONS
               for f in c["findings"]):
            raise ValueError("Unknown recommendation")
    scan = dict(schemaVersion=1, scanId=str(scan_id),
                createdAt=datetime.fromtimestamp(created, timezone.utc).isoformat().replace("+00:00", "Z"),
                scope={"region": "us-east-2", "exclusions": ["outside-region", "directory-buckets"]},
                rulesVersion="c02-v1", controls=controls, **metrics(controls))
    return checked("Scan", scan)


class Scans:
    def __init__(self, repo: Audits, session, reference_key, *, engine=audit,
                 clock=time.monotonic, wall=time.time, new_id=uuid7, target_binding=None, assistant=None):
        self.repo, self.session, self.reference_key = repo, session, reference_key
        self.engine, self.clock, self.wall, self.new_id = engine, clock, wall, new_id
        self.target_binding = target_binding
        self.assistant = assistant

    def create(self, owner, deadline):
        context = Context(owner, "us-east-2", self.reference_key)
        budget = min(14, deadline - self.clock() - 11)
        if budget <= 0:
            raise Problem(503, "DEADLINE")
        result = self.engine(self.session, context, seconds=budget, clock=self.clock)
        scan = assemble(result, self.new_id(), self.wall())
        if deadline - self.clock() < 4:
            raise Problem(503, "DEADLINE")
        self.repo.create(owner, scan, continuity=marker(self.reference_key, owner, self.target_binding))
        if self.clock() >= deadline:
            raise Problem(503, "WRITE_UNCONFIRMED")
        return scan

    def page(self, owner, cursor):
        return self.repo.list_page(owner, cursor)

    def compare(self, owner, baseline_id, current_id):
        if baseline_id == current_id:
            raise Problem(400, "INVALID_REQUEST")
        baseline = self.repo.get_record(owner, baseline_id)
        current = self.repo.get_record(owner, current_id)
        if baseline is None or current is None:
            raise Problem(404, "NOT_FOUND")
        return dict(baselineId=baseline_id, currentId=current_id,
                    status=compatibility(baseline, current))

    def detail(self, owner, scan_id):
        scan = self.repo.get(owner, scan_id)
        if scan is None:
            raise Problem(404, "NOT_FOUND")
        return checked("Scan", scan)

    def explain(self, owner, scan_id, finding_id, *, deadline=None):
        scan = self.detail(owner, scan_id)
        for control in scan["controls"]:
            for finding in control["findings"]:
                if finding["findingId"] == finding_id:
                    if deadline is not None and self.assistant is not None:
                        rule = control["ruleId"]
                        if rule != finding["remediationId"]:
                            raise Problem(404, "NOT_FOUND")
                        answer = self.assistant(rule, finding["severity"], deadline)
                        if answer:
                            return dict(source="BEDROCK", explanation=answer)
                    entry = RECOMMENDATIONS[finding["remediationId"]]
                    return dict(source="LOCAL", explanation=f"{entry.action} {entry.verify}")
        raise Problem(404, "NOT_FOUND")
