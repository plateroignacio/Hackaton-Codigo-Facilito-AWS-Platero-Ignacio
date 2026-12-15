"""Build twice. Package the two immutable releases independently."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.build'
FRONT = ROOT / 'frontend'


def build():
    subprocess.run(['npm.cmd' if os.name == 'nt' else 'npm', 'run', 'build'], cwd=FRONT, check=True)
    result = {}
    for mode in ('demo', 'private'):
        base = FRONT / 'dist' / mode
        files = {p.relative_to(base).as_posix(): p.read_bytes() for p in sorted(base.rglob('*')) if p.is_file()}
        if 'index.html' not in files or any(not (n in ('index.html', 'callback.html') or
                                               n.startswith('assets/') and n.endswith(('.js', '.css', '.svg')))
                                           for n in files):
            raise SystemExit('Unexpected release contents')
        if mode == 'demo' and ('callback.html' in files or b"connect-src 'none'" not in files['index.html']):
            raise SystemExit('Demo boundary violated')
        if mode == 'private' and ('callback.html' not in files or b"connect-src 'self'" not in files['index.html']):
            raise SystemExit('Private boundary violated')
        result[mode] = files
    return result


if __name__ == '__main__':
    outputs = build()
    if build() != outputs:
        raise SystemExit('Web releases differ')
    OUT.mkdir(exist_ok=True)
    for mode, files in outputs.items():
        archive = OUT / f'{mode}.zip'
        with zipfile.ZipFile(archive, 'w') as z:
            for name, data in files.items():
                meta = zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0))
                meta.create_system = 3
                meta.external_attr = 0o100644 << 16
                z.writestr(meta, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        manifest = {name: hashlib.sha256(data).hexdigest() for name, data in files.items()}
        (OUT / (mode + '.manifest.json')).write_text(json.dumps(manifest, sort_keys=True), encoding='utf8')
        print(mode, len(files), hashlib.sha256(archive.read_bytes()).hexdigest())
