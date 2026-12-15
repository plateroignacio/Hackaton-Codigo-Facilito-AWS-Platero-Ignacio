"""Check publishable paths without reading or printing private file contents."""
from fnmatch import fnmatchcase
from pathlib import PurePosixPath
import subprocess
import sys


def forbidden(name: str) -> bool:
    path = PurePosixPath(name.replace("\\", "/").lower())
    if set(path.parts) & {".aws", ".terraform", "secrets", "private", "audit-results", "scans"}:
        return True
    if path.name == ".env.example":
        return False
    return any(fnmatchcase(path.name, pattern) for pattern in (
        ".env", ".env.*", "*.env", "credentials", "credentials.*", "*.pem", "*.key",
        "*.p12", "*.pfx", "*.secret", "*.tfstate*", "*.tfvars*", "*.tfplan*",
        "*.plan", "*.tfbackend", "*.zip", "*.jwk", "*.p8", "*.tfvars.json", "*.tfplan.*",
        "tfplan*", "plan.json", "plan.out", "*.log", "id_rsa", "id_ed25519",
    ))


def main() -> int:
    names = sys.argv[1:]
    if not names:
        output = subprocess.check_output(
            ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"]
        )
        names = output.decode("utf-8", errors="replace").split("\0")
    if any(forbidden(name) for name in names):
        print("Publicación bloqueada por ruta sensible.", file=sys.stderr)
        return 1
    print("Rutas aptas para revisión.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
