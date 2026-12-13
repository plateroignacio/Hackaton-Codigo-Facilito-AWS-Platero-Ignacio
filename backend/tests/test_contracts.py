import json
from copy import deepcopy
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator, FormatChecker
from openapi_spec_validator import validate

ROOT = Path(__file__).resolve().parents[2] / "contracts"
API = json.loads((ROOT / "openapi.json").read_text(encoding="utf-8"))
DATA = json.loads((ROOT / "synthetic.json").read_text(encoding="utf-8"))


def validator(name):
    schema = {"components": API["components"], "$ref": f"#/components/schemas/{name}"}
    return Draft202012Validator(schema, format_checker=FormatChecker())


def test_api():
    validate(API)
    assert sum(map(len, API["paths"].values())) == 5
    for path in API["paths"].values():
        for operation in path.values():
            assert operation["security"][0]["Cognito"]
            assert {"400", "401", "403", "404", "429", "503"} <= operation["responses"].keys()


@pytest.mark.parametrize("name", API["components"]["schemas"])
def test_schema_definition(name):
    Draft202012Validator.check_schema(API["components"]["schemas"][name])


@pytest.mark.parametrize("status", ["COMPATIBLE", "INCOMPATIBLE", "UNVERIFIED"])
def test_compatibility_schema(status):
    check = validator("Compatibility")
    result = dict(baselineId="first", currentId="next", status=status)
    check.validate(result)
    for invalid in ({"baselineId": ""}, {"currentId": None}, {"status": "RESOLVED"},
                    {"owner": "x"}, {"continuity": "x"}):
        assert not check.is_valid(result | invalid)
    for key in result:
        assert not check.is_valid({k: v for k, v in result.items() if k != key})


@pytest.mark.parametrize("case", DATA["cases"], ids=lambda item: item["name"])
def test_scan(case):
    scan = deepcopy(DATA["base"]) | case["changes"]
    scan["controls"][0].update(case["control"])
    for field in case["remove"]:
        if field.startswith("controls.0."):
            del scan["controls"][0][field.split(".")[-1]]
        else:
            del scan[field]
    errors = list(validator("Scan").iter_errors(scan))
    assert (not errors) == case["valid"], [error.validator for error in errors]
    if case["name"] == "missing version":
        assert any("schemaVersion" in error.message for error in errors)


@pytest.mark.parametrize("field", ["account", "role", "owner"])
def test_private_fields(field):
    for name, body in [("Start", {}), ("AnalysisInput", {"findingId": "sample"})]:
        check = validator(name)
        assert check.is_valid(body)
        assert not check.is_valid({**body, field: "synthetic"})


def test_comparison_and_fallback():
    assert DATA["comparisons"] == [
        {"previous": "FAIL", "current": state, "result": "UNVERIFIED"}
        for state in ("UNKNOWN", "ERROR")
    ]
    fallback = DATA["fallback"]
    validator("Analysis").validate(fallback["analysis"])
    assert fallback["analysis"]["source"] == "LOCAL"
    assert fallback["before"] == fallback["after"]
