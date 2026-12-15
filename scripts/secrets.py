"""Gitleaks on reachable Git history and publishable tracked/untracked text only."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import os
import platform
import subprocess
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WINDOWS = os.name == 'nt'
BINARY = 'gitleaks.exe' if WINDOWS else 'gitleaks'
TOOL = ROOT / '.local' / BINARY
VERSION = '8.28.0'
PLATFORM, HASH = (
    ('windows_x64.zip', 'da6458e8864af553807de1c46a7a8eac0880bd6b99ba56288e87e86a45af884f')
    if WINDOWS else
    ('linux_x64.tar.gz', 'a65b5253807a68ac0cafa4414031fd740aeb55f54fb7e55f386acb52e6a840eb')
)


def install():
    if platform.machine().lower() not in ('amd64', 'x86_64'):
        raise SystemExit('amd64 required')
    TOOL.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=TOOL.parent) as tmp:
        archive = Path(tmp) / PLATFORM
        url = f'https://github.com/gitleaks/gitleaks/releases/download/v{VERSION}/gitleaks_{VERSION}_{PLATFORM}'
        subprocess.run(['curl', '--proto', '=https', '--proto-redir', '=https', '-fsSL', '--retry', '2',
                        '-o', archive, url], check=True)
        if hashlib.sha256(archive.read_bytes()).hexdigest() != HASH:
            raise SystemExit('Invalid Gitleaks digest')
        if WINDOWS:
            with zipfile.ZipFile(archive) as z:
                data = z.read(BINARY)
        else:
            with tarfile.open(archive) as tar:
                data = tar.extractfile(BINARY).read()
        temp = Path(tmp) / BINARY
        temp.write_bytes(data)
        temp.chmod(0o755)
        os.replace(temp, TOOL)


def scan():
    subprocess.run([TOOL, 'git', '--redact=100', '--no-banner', '--log-opts=--all', '.'], cwd=ROOT, check=True)
    names = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT)
    with TemporaryDirectory() as tmp:
        for name in names.decode().split(chr(0)):
            path = ROOT / name
            if not name or not path.is_file():
                continue
            if path.is_symlink() or not path.resolve().is_relative_to(ROOT):
                raise SystemExit('Untrusted file reference')
            target = Path(tmp) / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(path.read_bytes())
        subprocess.run([TOOL, 'dir', '--redact=100', '--no-banner', tmp], check=True)


if __name__ == '__main__':
    install()
    scan()
