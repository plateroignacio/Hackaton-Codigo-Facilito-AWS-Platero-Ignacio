"""Trust only verified HTTP API v2 authorizer context, never caller headers."""
from dataclasses import dataclass
from hashlib import sha256
import math

from nuvarkis.application.contracts import Problem, encode


@dataclass(frozen=True)
class Cognito:
    issuer: str
    client: str
    prefix: str
    audience: str | None = None

    def authorize(self, request, scope, now):
        if not all((self.issuer, self.client, self.prefix)):
            raise Problem(503, "CONFIGURATION")
        try:
            claims = request["authorizer"]["jwt"]["claims"]
            sub = claims["sub"]
            expiry = float(claims["exp"])
            valid = (isinstance(sub, str) and sub.strip() and sub == sub.strip()
                     and claims["iss"] == self.issuer and claims["client_id"] == self.client
                     and claims["token_use"] == "access"
                     and ("aud" not in claims or claims["aud"] == (self.audience or self.client))
                     and math.isfinite(expiry) and expiry > now)
            scopes = claims.get("scope", "")
        except (KeyError, TypeError, ValueError, OverflowError):
            valid = False
        if not valid:
            raise Problem(401, "UNAUTHORIZED")
        if not isinstance(scopes, str) or f"{self.prefix}/{scope}" not in scopes.split():
            raise Problem(403, "FORBIDDEN")
        return sha256(encode([self.issuer, sub]).encode()).hexdigest()
