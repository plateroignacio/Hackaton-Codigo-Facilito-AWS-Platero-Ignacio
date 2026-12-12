"""Use the same offline v1 schemas for HTTP and persisted documents."""
from functools import cache
import json
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

API = json.loads((Path(__file__).resolve().parents[4] / "contracts/openapi.json")
                 .read_text(encoding="utf8"))


@cache
def validator(name):
    schema = {"components": API["components"], "$ref": f"#/components/schemas/{name}"}
    return Draft202012Validator(schema, format_checker=FormatChecker())


def checked(name, value):
    validator(name).validate(value)
    return value


def encode(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, allow_nan=False,
                      separators=(",", ":"))


class Problem(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status, self.code = status, code
