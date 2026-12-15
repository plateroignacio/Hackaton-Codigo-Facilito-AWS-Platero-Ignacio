"""Gateway HTTP API v2 adapter. Route, scope and response schemas come from OpenAPI."""
from contextlib import nullcontext
import base64
import json
import math
import time
from urllib.parse import parse_qsl
from uuid import uuid4

from botocore.exceptions import StubResponseError
from jsonschema import ValidationError

from nuvarkis.application.contracts import API, Problem, checked, encode

ROUTES = {f"{method.upper()} /v1{path}": operation
          for path, methods in API["paths"].items() for method, operation in methods.items()}
MESSAGES = {400: "Solicitud inválida.", 401: "Identidad inválida.", 403: "Acceso denegado.",
            404: "Recurso no encontrado.", 429: "Cuota agotada.", 503: "Servicio no disponible."}


def schema_name(container):
    return container["content"]["application/json"]["schema"]["$ref"].split("/")[-1]


def unique(pairs):
    values = dict(pairs)
    if len(values) != len(pairs):
        raise ValueError("Duplicate key")
    return values


def invalid_constant(_):
    raise ValueError("Invalid number")


def parse(event, operation):
    try:
        params = event.get("pathParameters")
        if params is None:
            params = {}
        query = unique(parse_qsl(event["rawQueryString"], keep_blank_values=True,
                                 strict_parsing=True, errors="strict", max_num_fields=1))
        if "queryStringParameters" in event and query != (event["queryStringParameters"] or {}):
            raise ValueError
        for source, values in (("path", params), ("query", query)):
            allowed = {p["name"] for p in operation["parameters"] if p["in"] == source}
            if not isinstance(values, dict) or not set(values) <= allowed:
                raise ValueError
            required = {p["name"] for p in operation["parameters"]
                        if p["in"] == source and p.get("required")}
            if not required <= values.keys():
                raise ValueError
            if any(not isinstance(v, str) or not v.strip() for v in values.values()):
                raise ValueError
        body = event.get("body")
        if "requestBody" in operation:
            headers = event.get("headers") or {}
            if not isinstance(headers, dict):
                raise ValueError
            for name, value in headers.items():
                if name.lower() == "content-type" and (
                    not isinstance(value, str) or value.split(";")[0].strip().lower() != "application/json"
                ):
                    raise ValueError
            if not isinstance(body, str) or type(event.get("isBase64Encoded", False)) is not bool:
                raise ValueError
            if event.get("isBase64Encoded"):
                body = base64.b64decode(body, validate=True).decode("utf8")
            body = json.loads(body, object_pairs_hook=unique, parse_constant=invalid_constant)
            checked(schema_name(operation["requestBody"]), body)
        elif body not in (None, ""):
            raise ValueError
        if "baselineId" in query and query["baselineId"] == params.get("id"):
            raise ValueError
        return params.get("id"), query, body
    except (ValueError, TypeError, KeyError, RecursionError, ValidationError):
        raise Problem(400, "INVALID_REQUEST") from None


class Api:
    def __init__(self, identity, service_factory, quota, *, wall=time.time,
                 clock=time.monotonic, emit=print, routes=None, reserve=None):
        self.routes = ROUTES if routes is None else routes
        self.reserve = reserve
        self.identity, self.service_factory, self.quota = identity, service_factory, quota
        self.wall, self.clock, self.emit = wall, clock, emit

    def dispatch(self, route, event, runtime, started):
        if route not in self.routes:
            raise Problem(404, "NOT_FOUND")
        method, _ = route.split()
        request = event.get("requestContext") or {}
        if not isinstance(request, dict) or not isinstance(request.get("http"), dict):
            raise Problem(400, "INVALID_REQUEST")
        if (event.get("version") != "2.0" or request.get("http", {}).get("method") != method
                or request.get("routeKey", route) != route):
            raise Problem(400, "INVALID_REQUEST")
        op = ROUTES[route]
        now = self.wall()
        owner = self.identity.authorize(request, op["security"][0]["Cognito"][0], now)
        scan_id, query, body = parse(event, op)
        if not self.quota(owner, route):
            raise Problem(429, "RATE_LIMIT")
        age = now - request["timeEpoch"] / 1000
        remaining = runtime.get_remaining_time_in_millis() / 1000
        if not math.isfinite(age) or age < 0 or not math.isfinite(remaining):
            raise Problem(503, "DEADLINE")
        deadline = min(started + 25 - age, self.clock() + remaining - 1)
        if deadline - self.clock() < 4:
            raise Problem(503, "DEADLINE")
        with self.reserve(owner, route) if self.reserve else nullcontext():
            return self.execute(route, owner, scan_id, query, body, deadline)

    def execute(self, route, owner, scan_id, query, body, deadline):
        service = self.service_factory()
        if deadline - self.clock() < 1:
            raise Problem(503, "DEADLINE")
        if route == "POST /v1/scans":
            result = service.create(owner, deadline)
            status = 201
        else:
            status = 200
            if route == "GET /v1/scans":
                result = service.page(owner, query.get("cursor"))
            elif route == "GET /v1/scans/{id}/compatibility":
                result = service.compare(owner, query["baselineId"], scan_id)
            elif route == "GET /v1/scans/{id}":
                result = service.detail(owner, scan_id)
            elif route == "POST /v1/scans/{id}/assistant":
                result = service.explain(owner, scan_id, body["findingId"], deadline=deadline)
            elif route == "POST /v1/scans/{id}/analysis":
                result = service.explain(owner, scan_id, body["findingId"])
            else:
                raise Problem(404, "NOT_FOUND")
        checked(schema_name(ROUTES[route]["responses"][str(status)]), result)
        if self.clock() >= deadline:
            raise Problem(503, "DEADLINE")
        return status, encode(result)

    def __call__(self, event, runtime):
        started = self.clock()
        request_id = str(uuid4())
        route = event.get("routeKey") if isinstance(event, dict) else None
        if not isinstance(route, str) or route not in ROUTES:
            route = ""
        try:
            status, payload = self.dispatch(route, event, runtime, started)
            code = "OK"
        except (AssertionError, StubResponseError):
            raise
        except Problem as problem:
            status, code = problem.status, problem.code
        except Exception:
            status, code = 503, "UNAVAILABLE"
        if status >= 400:
            payload = encode(checked("Error", {"code": code, "message": MESSAGES[status],
                                               "requestId": request_id}))
        method, _, template = route.partition(" ")
        self.emit(encode(dict(requestId=request_id, method=method, route=template,
                              status=status, code=code, durationMs=int((self.clock()-started)*1000))))
        return {"statusCode": status, "body": payload,
                "headers": {"Content-Type": "application/json", "Cache-Control": "no-store",
                            "X-Request-Id": request_id}}
