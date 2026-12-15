"""Structural checks runnable with the Python standard library alone."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
API = json.loads((ROOT / "contracts/openapi.json").read_text(encoding="utf-8"))
DATA = json.loads((ROOT / "contracts/synthetic.json").read_text(encoding="utf-8"))


class StructureTests(unittest.TestCase):
    def test_references(self):
        def walk(value):
            if isinstance(value, list):
                for element in value:
                    walk(element)
            elif isinstance(value, dict):
                if "$ref" in value:
                    self.assertTrue(value["$ref"].startswith("#/"))
                    target = API
                    for key in value["$ref"][2:].split("/"):
                        target = target[key]
                for child in value.values():
                    walk(child)
        walk(API)

    def test_requests(self):
        scopes = {
            ("post", "/scans"): "scans:write",
            ("get", "/scans"): "scans:read",
            ("get", "/scans/{id}"): "scans:read",
            ("get", "/scans/{id}/compatibility"): "scans:read",
            ("post", "/scans/{id}/assistant"): "analysis:write",
            ("post", "/scans/{id}/analysis"): "analysis:write",
        }
        self.assertEqual(API["servers"], [{"url": "/v1"}])
        for path, operations in API["paths"].items():
            for method, operation in operations.items():
                self.assertEqual(operation["security"], [{"Cognito": [scopes.pop((method, path))]}])
                if method == "post":
                    ref = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"]
                    schema = API["components"]["schemas"][ref.split("/")[-1]]
                    self.assertFalse(schema["additionalProperties"])
                    self.assertEqual(set(schema["properties"]), set() if path == "/scans" else {"findingId"})
        self.assertFalse(scopes)

    def test_examples(self):
        self.assertEqual([control["ruleId"] for control in DATA["base"]["controls"]],
                         [f"NUV-{i:03}" for i in range(1, 7)])
        self.assertEqual(DATA["fallback"]["before"], DATA["fallback"]["after"])
        self.assertEqual(DATA["fallback"]["analysis"]["source"], "LOCAL")
        self.assertEqual(DATA["comparisons"], [
            {"previous": "FAIL", "current": status, "result": "UNVERIFIED"}
            for status in ["UNKNOWN", "ERROR"]
        ])

    def test_missing_version(self):
        schema = API["components"]["schemas"]["Scan"]
        sample = DATA["base"].copy()
        self.assertFalse(set(schema["required"]) - sample.keys())
        del sample["schemaVersion"]
        self.assertEqual(set(schema["required"]) - sample.keys(), {"schemaVersion"})

    def test_file_guard(self):
        for name, expected in [("main.tfstate", 1), ("private.tfvars.json", 1), ("release.zip", 1), ("local.plan", 1), ("test/.env", 1), (".env.example", 0)]:
            result = subprocess.run([sys.executable, str(ROOT / "scripts/check_files.py"), name],
                                    capture_output=True)
            self.assertEqual(result.returncode, expected)
            self.assertNotIn(name.encode(), result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
