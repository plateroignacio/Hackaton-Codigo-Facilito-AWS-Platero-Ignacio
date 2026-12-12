"""Pure decisions. Only constant, allowlisted facts can leave the domain."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Decision:
    facts: tuple[str, ...] = ()
    uncertain: bool = False


def bucket(observation):
    public, grants = observation
    facts = {"Política potencialmente pública"} if public is True else set()
    uncertain = type(public) is not bool or not isinstance(grants, list)
    for grant in grants or []:
        grantee = grant.get("Grantee", {})
        kind = grantee.get("Type")
        if not grant.get("Permission") or kind not in ("CanonicalUser", "Group", "AmazonCustomerByEmail"):
            uncertain = True
        elif kind == "Group":
            uri = grantee.get("URI")
            if uri not in ("http://acs.amazonaws.com/groups/global/AllUsers",
                           "http://acs.amazonaws.com/groups/global/AuthenticatedUsers",
                           "http://acs.amazonaws.com/groups/s3/LogDelivery"):
                uncertain = True
            for group in ("AllUsers", "AuthenticatedUsers"):
                if uri == "http://acs.amazonaws.com/groups/global/" + group:
                    facts.add("ACL colectiva " + group)
    return Decision(tuple(sorted(facts)), uncertain)


def ingress(permissions):
    if not isinstance(permissions, list):
        return Decision(uncertain=True)
    facts = set()
    uncertain = False
    for item in permissions:
        protocol = item.get("IpProtocol")
        if protocol not in ("tcp", "udp", "icmp", "icmpv6", "-1") and not (
            isinstance(protocol, str) and protocol.isdecimal() and 0 <= int(protocol) <= 255
        ):
            uncertain = True
        if protocol not in ("tcp", "6", "-1"):
            continue
        low, high = item.get("FromPort"), item.get("ToPort")
        if protocol == "-1":
            low, high = 0, 65535
        if not isinstance(low, int) or not isinstance(high, int) or not 0 <= low <= high <= 65535:
            uncertain = True
            continue
        if not any(item.get(k) for k in ("IpRanges", "Ipv6Ranges", "PrefixListIds", "UserIdGroupPairs")):
            uncertain = True
        for field, cidr, world, family in (("IpRanges", "CidrIp", "0.0.0.0/0", "IPv4"),
                                            ("Ipv6Ranges", "CidrIpv6", "::/0", "IPv6")):
            for source in item.get(field, []):
                if not source.get(cidr):
                    uncertain = True
                if source.get(cidr) == world:
                    for port in (22, 3389):
                        if low <= port <= high:
                            facts.add(f"TCP {port} · origen mundial {family}")
    return Decision(tuple(sorted(facts)), uncertain)


def administrative(statements):
    broad = uncertain = False
    for item in statements:
        if not isinstance(item, dict) or item.get("Effect") not in ("Allow", "Deny"):
            uncertain = True
            continue
        if item["Effect"] == "Deny":
            continue
        if "NotAction" in item or "NotResource" in item:
            uncertain = True
            continue
        values = [item.get(k) for k in ("Action", "Resource")]
        lists = [v if isinstance(v, list) else [v] for v in values]
        if any(not seq or not all(isinstance(v, str) and v for v in seq) for seq in lists):
            uncertain = True
        elif all("*" in seq for seq in lists):
            if "Condition" in item:
                uncertain = True
            else:
                broad = True
    return Decision(("Concesión administrativa potencial, sin evaluar permisos efectivos",)
                    if broad else (), uncertain)


def required_flag(fact):
    def evaluate(value):
        return Decision((fact,) if value is False else (), type(value) is not bool)
    return evaluate


@dataclass(frozen=True)
class Recommendation:
    action: str
    verify: str


RECOMMENDATIONS = {
    "NUV-001": Recommendation("Revisar política y ACL del bucket.",
                              "Releer política y ACL sin publicidad ni concesión colectiva."),
    "NUV-002": Recommendation("Limitar los orígenes del acceso administrativo.",
                              "Releer ingreso sin TCP 22 ni 3389 mundial en IPv4 o IPv6."),
    "NUV-003": Recommendation("Asociar MFA al usuario de consola.",
                              "Confirmar el perfil y un dispositivo MFA asignado."),
    "NUV-004": Recommendation("Sustituir la concesión global por permisos delimitados.",
                              "Releer políticas y versiones vigentes sin ambigüedad ni Allow global."),
    "NUV-005": Recommendation("Planificar migración revisada a almacenamiento cifrado.",
                              "Verificar Encrypted verdadero en cada volumen del alcance."),
    "NUV-006": Recommendation("Solicitar registro CloudTrail que cubra la región.",
                              "Comprobar IsLogging verdadero en un trail aplicable."),
}
