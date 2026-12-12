"""One private session, explicit operation allowlist and bounded retries."""
import random
import time

from botocore.config import Config
from botocore.exceptions import (
    ClientError, ConnectTimeoutError, ReadTimeoutError, NoCredentialsError,
    PartialCredentialsError, CredentialRetrievalError, TokenRetrievalError,
)

READS = {
    "s3": {"list_buckets", "get_bucket_policy_status", "get_bucket_acl"},
    "iam": {"list_users", "get_login_profile", "list_mfa_devices",
            "get_account_authorization_details"},
    "ec2": {"describe_volumes", "describe_security_groups"},
    "cloudtrail": {"describe_trails", "get_trail_status"},
}
DENIED = {"AccessDenied", "AccessDeniedException", "UnauthorizedOperation",
          "AuthFailure", "InvalidClientTokenId", "InvalidAccessKeyId",
          "ExpiredToken", "ExpiredTokenException", "UnrecognizedClientException",
          "RequestExpired", "InvalidToken", "SignatureDoesNotMatch"}
TRANSIENT = {"Throttling", "ThrottlingException", "RequestLimitExceeded",
             "TooManyRequestsException", "SlowDown", "RequestTimeout"}


class Issue(Exception):
    def __init__(self, reason, status="UNKNOWN"):
        super().__init__(reason)
        self.reason, self.status = reason, status


class Reader:
    def __init__(self, session, region, *, seconds=30, clock=time.monotonic,
                 sleep=time.sleep, jitter=random.random):
        self.session, self.region = session, region
        self.clock, self.sleep, self.jitter = clock, sleep, jitter
        self.deadline = clock() + seconds
        self.clients = {}
        self.issues = []

    def read(self, service, method, *, home=None, **params):
        if method not in READS.get(service, ()):
            raise ValueError("Operation outside audit scope")
        region = home or self.region
        key = service, region
        for attempt in range(3):
            if self.clock() >= self.deadline:
                raise Issue("DEADLINE", "ERROR")
            try:
                if key not in self.clients:
                    config = Config(retries={"total_max_attempts": 1, "mode": "standard"},
                                    connect_timeout=2, read_timeout=4,
                                    ignore_configured_endpoint_urls=True)
                    self.clients[key] = self.session.client(service, region_name=region,
                                                            config=config)
                response = getattr(self.clients[key], method)(**params)
                if self.clock() >= self.deadline:
                    raise Issue("DEADLINE", "ERROR")
                return response
            except (NoCredentialsError, PartialCredentialsError,
                    CredentialRetrievalError, TokenRetrievalError):
                raise Issue("AUTH") from None
            except ClientError as exc:
                code = exc.response.get("Error", {}).get("Code")
                http = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode", 0)
                if code in DENIED or http in (401, 403):
                    raise Issue("ACCESS_DENIED") from None
                if code == "NoSuchBucketPolicy" and method == "get_bucket_policy_status":
                    return {"PolicyStatus": {"IsPublic": False}}
                if code == "NoSuchEntity" and method == "get_login_profile":
                    return {"absent": True}
                if code not in TRANSIENT and http != 429 and not 500 <= http < 600:
                    raise Issue("UNAVAILABLE") from None
            except (ConnectTimeoutError, ReadTimeoutError, TimeoutError):
                pass
            if attempt == 2:
                raise Issue("RETRY_EXHAUSTED", "ERROR")
            delay = 0.2 * 2**attempt * self.jitter()
            if self.clock() + delay >= self.deadline:
                raise Issue("DEADLINE", "ERROR")
            self.sleep(delay)

    def optional(self, *args, **kwargs):
        try:
            return self.read(*args, **kwargs)
        except Issue as exc:
            self.issues.append((exc.status, exc.reason))
            return {}

    def pages(self, service, method, **params):
        field = {"iam": "Marker", "ec2": "NextToken", "s3": "ContinuationToken"}[service]
        seen = set()
        while True:
            page = self.read(service, method, **params)
            yield page
            token = page.get(field)
            if service == "iam":
                if page.get("IsTruncated") is False and not token:
                    return
                if page.get("IsTruncated") is not True:
                    raise Issue("PAGINATION", "ERROR")
            elif field not in page:
                return
            if not token or token in seen:
                raise Issue("PAGINATION", "ERROR")
            seen.add(token)
            params[field] = token

    def rows(self, service, method, field, **params):
        for page in self.pages(service, method, **params):
            if not isinstance(page.get(field), list):
                raise Issue("MISSING_INVENTORY")
            yield from page[field]
