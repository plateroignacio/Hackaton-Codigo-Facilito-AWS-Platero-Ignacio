interface Guide {
  risk: string
  review: string
  caution: string
  cli: string
  terraform?: string
  verify: string
  limits: string
}

// Reviewed display text only. Resource references never become command arguments.
export const guides: Record<string, Guide> = {
  'NUV-001': {
    risk: 'Public policies or group grants may expose objects to unintended readers.',
    review:
      'In S3 → Buckets → Permissions, review the policy and ACL. Remove unintended public grants and review Block Public Access with the owner.',
    caution: 'Public sites and cross-account integrations may depend on current permissions.',
    cli: 'aws s3api get-bucket-policy-status --bucket <BUCKET>\naws s3api get-bucket-acl --bucket <BUCKET>',
    terraform:
      '# aws_s3_bucket_public_access_block for a private bucket\nblock_public_acls = true\nignore_public_acls = true\nblock_public_policy = true\nrestrict_public_buckets = true',
    verify: 'Recheck policy status and ACL grants. Confirm approved clients still have access.',
    limits: 'Effective access also depends on account settings and other policies.',
  },
  'NUV-002': {
    risk: 'Internet-wide SSH or RDP access can expose remote sign-in services to unwanted attempts.',
    review:
      'In EC2 → Security Groups → Inbound rules, review TCP 22 and 3389 including wider ranges. Replace world access with approved private sources.',
    caution: 'Confirm another administrative path before restricting access to avoid lockout.',
    cli: 'aws ec2 describe-security-groups --group-ids <GROUP_ID> --region <REGION>',
    terraform:
      '# aws_vpc_security_group_ingress_rule for reviewed IPv4 access\ncidr_ipv4 = var.approved_private_cidr\nip_protocol = "tcp"\nfrom_port = var.management_port\nto_port = var.management_port',
    verify: 'Check all IPv4 and IPv6 rules for world access and confirm authorized connectivity.',
    limits: 'A security group alone cannot establish end-to-end reachability.',
  },
  'NUV-003': {
    risk: 'A stolen password may be sufficient for console access without MFA.',
    review:
      'In IAM → Users → Security credentials, coordinate enrollment of an approved MFA device with the user.',
    caution: 'Confirm a recovery path before changing sign-in requirements.',
    cli: 'aws iam list-mfa-devices --user-name <USER_NAME>',
    verify: 'Confirm device assignment and a successful sign-in using MFA.',
    limits:
      'Device enrollment needs user participation. Assignment alone does not guarantee enforcement.',
  },
  'NUV-004': {
    risk: 'Broad administrative rights can turn one mistake into changes across unrelated resources.',
    review:
      'In IAM → Policies, inspect active versions and attachments. Plan narrowly scoped permissions with each workload owner.',
    caution: 'Removing grants can interrupt automation or emergency access.',
    cli: 'aws iam get-policy-version --policy-arn <POLICY_ARN> --version-id <VERSION_ID>',
    verify:
      'Recheck active and inline policies for unrestricted grants and validate required workflows.',
    limits:
      'The required actions and resources depend on the workload. No generic replacement policy is safe.',
  },
  'NUV-005': {
    risk: 'An unencrypted volume lacks the protection provided by EBS encryption at rest. Actual exposure depends on access controls.',
    review:
      'In EC2 → Volumes, confirm the encryption state. Plan a migration to an encrypted replacement with the application owner.',
    caution: 'Check key access, recovery and downtime before any replacement.',
    cli: 'aws ec2 describe-volumes --volume-ids <VOLUME_ID> --region <REGION>',
    terraform: '# New aws_ebs_volume only\nencrypted = true\nkms_key_id = var.approved_key_arn',
    verify:
      'Confirm encryption and application access on the replacement before retiring any original volume.',
    limits: 'This check cannot determine your recovery requirements.',
  },
  'NUV-006': {
    risk: 'Missing regional trail coverage may leave investigations without an event record.',
    review:
      'In CloudTrail → Trails, review regional coverage. Arrange logging to an approved destination with the trail owner.',
    caution: 'Review storage costs, destination permissions and retention requirements.',
    cli: 'aws cloudtrail get-trail-status --name <TRAIL_ARN> --region <HOME_REGION>',
    terraform: '# aws_cloudtrail covering the reviewed region\nenable_logging = true',
    verify: 'Confirm logging is active for the region and check recent successful event delivery.',
    limits: 'Logging status alone does not prove event completeness.',
  },
}
