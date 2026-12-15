"""Install a pinned Terraform binary in this checkout. Never use the global PATH."""
import hashlib
import os
from pathlib import Path
import platform
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.17.3'
DIGESTS = {
    'windows': '21755094fca331f6e29c07f8cb43fbf2827416ed35798eea32fcf6dade10b1b9',
    'linux': 'c020da3e2b9e6ab1484119034bfe4233aa2b1669fc10e2455edded020ccd0510',
}
SYSTEM = platform.system().lower()
BINARY = 'terraform.exe' if SYSTEM == 'windows' else 'terraform'
TF = ROOT / '.local' / SYSTEM / BINARY


def install():
    if SYSTEM not in DIGESTS or platform.machine().lower() not in ('x86_64', 'amd64'):
        raise SystemExit('Requires Windows or Linux amd64')
    TF.parent.mkdir(parents=True, exist_ok=True)
    name = f'terraform_{VERSION}_{SYSTEM}_amd64.zip'
    with TemporaryDirectory(dir=TF.parent) as folder:
        archive = Path(folder) / name
        subprocess.run(['curl', '--proto', '=https', '--proto-redir', '=https', '-fsSL',
                        '--retry', '2', '-o', str(archive),
                        f'https://releases.hashicorp.com/terraform/{VERSION}/{name}'], check=True)
        if hashlib.sha256(archive.read_bytes()).hexdigest() != DIGESTS[SYSTEM]:
            raise SystemExit('Terraform checksum mismatch')
        with ZipFile(archive) as z:
            binary = Path(z.extract(BINARY, folder))
        binary.chmod(0o755)
        os.replace(binary, TF)
    subprocess.run([TF, 'version'], env=dict(os.environ, CHECKPOINT_DISABLE='1'), check=True)


if __name__ == '__main__':
    install()
