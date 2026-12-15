"""Fail closed on deployment drift and unsafe local test definitions."""
from pathlib import Path
import re
from sys import exit

ROOT = Path(__file__).resolve().parents[1] / 'infrastructure/terraform'
ROOTS = ['bootstrap/state', 'bootstrap/budget', 'environments/hackathon']


def check():
    locks = [(ROOT / name / '.terraform.lock.hcl').read_bytes() for name in ROOTS]
    if len(set(locks)) != 1:
        exit('Provider locks disagree')
    for sha in (b'6b59582cebdf72fbd59bb5d857c2e6c9e1621d3e6aac0ebd74ec86616de80c6a',
                b'750df1446e107e98e55800122664e3a717f6201acd37412dc1277d5740c14e3b'):
        if b'zh:' + sha not in locks[0]:
            exit('Unverified provider package')
    for name in ROOTS:
        folder = ROOT / name
        versions = (folder / 'versions.tf').read_text()
        if not all(key in versions for key in ['= 1.17.3', '= 6.75.0', 'allowed_account_ids']):
            exit('Missing target guard or tool pin')
        for path in (folder / 'tests').glob('*.tftest.hcl'):
            text = path.read_text()
            if not re.search(r'mock_provider "aws"', text) or re.search(r'^\s*provider\s', text, re.M):
                exit('Tests require mocked AWS')
            if len(re.findall(r'^run "', text, re.M)) != len(re.findall(r'^\s*command\s*=\s*plan\s*$', text, re.M)):
                exit('Only mock plans permitted')
    files = [p for p in ROOT.rglob('*.tf') if '.terraform' not in p.parts]
    all_text = ' '.join(p.read_text() for p in files)
    if re.search(r'\b(access_key|secret_key|profile|force_destroy\s*=\s*true|provisioner|cors_configuration|aws_lambda_function_url|aws_iam_access_key)\b', all_text):
        exit('Unsafe infrastructure setting')
    for name, expressions in {
        'bootstrap/state': ['prevent_destroy=true','aws:SecureTransport','block_public_policy=true','AES256'],
        'modules/hosting': ['enable_auto_build=false','Managed-CachingDisabled','Managed-AllViewerExceptHostHeader',
                            '"/v1/*"','"/oauth2/token"','signing_behavior="always"','error_caching_min_ttl=0',
                            'cache_policy_id=data.aws_cloudfront_cache_policy.off.id','AWS:SourceArn','https-only'],
        'modules/identity': ['allow_admin_create_user_only=true','mfa_configuration="ON"',
                             'generate_secret=false','allowed_oauth_flows=["code"]','access_token_validity=5'],
        'modules/data': ['recovery_period_in_days=7','deletion_protection_enabled=true','PAY_PER_REQUEST','expiresAt'],
        'modules/gateway': ['authorization_type="JWT"','payload_format_version="2.0"','throttling_rate_limit='],
        'modules/monitoring': ['AWS/Lambda','aws:SourceAccount','threshold=3'],
        'modules/runtime': ['retention_in_days=7','python3.14','filebase64sha256','NUVARKIS_KEY_PARAMETER'],
        'bootstrap/budget': ['limit_amount="5"','actual50=50','actual80=80','forecast=100','include_credit=false']
    }.items():
        text = re.sub(r'\s+', '', (ROOT / name / 'main.tf').read_text())
        if any(expr not in text for expr in expressions):
            exit(f'Control missing in {name}')
    print('IaC local checks OK:', len(files), 'Terraform files and three equivalent provider locks')


if __name__ == '__main__':
    check()
