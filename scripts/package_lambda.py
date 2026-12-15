"""Reproducible Linux x86_64 deployment archive from the frozen production graph."""
import base64
import hashlib
from pathlib import Path
import platform
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.build'


def build():
    if sys.version_info[:2] != (3, 14) or platform.system() != 'Linux' or platform.machine() != 'x86_64':
        raise SystemExit('Use CPython 3.14 on Linux x86_64')
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        target = work / 'lib'
        requirements = work / 'requirements.txt'
        subprocess.run(['uv', 'export', '--locked', '--no-dev', '--no-emit-project',
                        '--format', 'requirements-txt', '--output-file', requirements],
                       cwd=ROOT / 'backend', check=True, stdout=subprocess.DEVNULL)
        subprocess.run(['uv', 'pip', 'install', '--python', sys.executable, '--only-binary', ':all:',
                        '--python-platform', 'x86_64-manylinux_2_28', '--require-hashes',
                        '--target', target, '-r', requirements], check=True)
        files = {p.relative_to(target).as_posix(): p for p in target.rglob('*')
                 if p.is_file() and '__pycache__' not in p.parts
                 and p.relative_to(target).parts[0] != 'bin'
                 and p.name not in ('RECORD', 'uv_cache.json', 'direct_url.json', 'uv_build.json')}
        files.update({p.relative_to(ROOT).as_posix(): p for p in (ROOT / 'backend/src').rglob('*.py')})
        files['entry.py'] = ROOT / 'backend/entry.py'
        files['contracts/openapi.json'] = ROOT / 'contracts/openapi.json'
        archive = work / 'backend.zip'
        with zipfile.ZipFile(archive, 'w') as z:
            for name, path in sorted(files.items()):
                meta = zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0))
                meta.external_attr = 0o100644 << 16
                z.writestr(meta, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        if archive.stat().st_size >= 50 * 1024**2 or sum(p.stat().st_size for p in files.values()) >= 250 * 1024**2:
            raise SystemExit('ZIP exceeds direct upload limits')
        clean = work / 'clean'
        with zipfile.ZipFile(archive) as z:
            z.extractall(clean)
        subprocess.run([sys.executable, '-ISB', '-c',
                        "import sys; sys.path.insert(0, '.'); import entry; "
                        "assert all(callable(getattr(entry, name)) for name in ('scan','read','assist'))"],
                       cwd=clean, check=True)
        return archive.read_bytes()


if __name__ == '__main__':
    first = build()
    if build() != first:
        raise SystemExit('Non-reproducible Lambda build')
    (OUT / 'backend.zip').write_bytes(first)
    print('Lambda ZIP bytes', len(first), 'base64-SHA256', base64.b64encode(hashlib.sha256(first).digest()).decode())
