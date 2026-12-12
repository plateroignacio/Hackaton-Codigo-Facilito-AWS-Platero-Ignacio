from copy import deepcopy
from itertools import product
from uuid import uuid7

import pytest

from nuvarkis.application.audit import Result
from nuvarkis.application.scans import assemble
from nuvarkis.domain.scoring import metrics
from test_contracts import DATA, validator


def controls(*states):
    rows = deepcopy(DATA["base"]["controls"])
    for c, state in zip(rows, states):
        c["status"] = state
        if state == "FAIL":
            c["findings"] = [dict(findingId="f", resourceRef="r", severity="HIGH",
                                  summary="synthetic", remediationId=c["ruleId"])]
    return rows


@pytest.mark.parametrize("states,status,score,coverage", [
    ([], "COMPLETE", 100, 100), (["FAIL"], "COMPLETE", 80, 100),
    (["UNKNOWN"], "PARTIAL", 80, 80), (["ERROR"], "PARTIAL", 80, 80),
    (["ERROR"]*6, "FAILED", None, 0), (["UNKNOWN"]*6, "PARTIAL", None, 0),
    (["NOT_APPLICABLE"]*6, "COMPLETE", None, None),
    (["PASS"]*4 + ["NOT_APPLICABLE"], "COMPLETE", 100, 100),
    (["FAIL","UNKNOWN","PASS","PASS","NOT_APPLICABLE"], "PARTIAL", 55.56, 77.78),
])
def test_aggregate(states, status, score, coverage):
    scan = assemble(Result(controls(*states), frozenset()), uuid7(), 100)
    validator("Scan").validate(scan)
    assert (scan["status"], scan["score"], scan["coverage"]) == (status, score, coverage)
    assert scan["provisional"] == (status != "COMPLETE")
    assert scan["scoreVersion"] == "weighted-v1"


def test_errors_do_not_improve_security():
    rows = controls()
    for states in product(("PASS", "FAIL", "NOT_APPLICABLE", "UNKNOWN"), repeat=6):
        for row, state in zip(rows, states):
            row["status"] = state
        before = metrics(rows)
        for row in rows:
            state = row["status"]
            if state not in ("PASS", "FAIL"):
                continue
            for loss in ("UNKNOWN", "ERROR"):
                row["status"] = loss
                after = metrics(rows)
                assert after["score"] is None or after["score"] <= before["score"]
                assert after["coverage"] < before["coverage"]
            row["status"] = state
