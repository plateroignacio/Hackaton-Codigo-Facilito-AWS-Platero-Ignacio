"""Offline provider tests. No backend, remote state, or cloud credentials."""
import os
import subprocess
from check_infra import check, ROOT, ROOTS
from terraform_tool import TF

if __name__ == '__main__':
    check()
    if not (ROOT.parents[1] / '.build/backend.zip').exists():
        raise SystemExit('Build backend.zip first')
    cache = TF.parent.parent / 'tf-cache'
    cache.mkdir(exist_ok=True)
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith(('AWS_', 'TF_', 'HCP_', 'TFE_'))}
    env.update(CHECKPOINT_DISABLE='1', AWS_EC2_METADATA_DISABLED='true',
               AWS_SHARED_CREDENTIALS_FILE=os.devnull, AWS_CONFIG_FILE=os.devnull,
               TF_IN_AUTOMATION='1', TF_PLUGIN_CACHE_DIR=cache.as_posix())

    def run(folder, *args):
        subprocess.run([TF, *args], cwd=folder, check=True, env=env)

    run(ROOT, 'fmt', '-check', '-recursive')
    for name in ROOTS:
        folder = ROOT / name
        run(folder, 'init', '-backend=false', '-input=false', '-lockfile=readonly', '-no-color')
        run(folder, 'validate', '-no-color')
        run(folder, 'test', '-no-color')
