// Synthetic display data only. No score computation.
const examples = {
  "sample": {
    "schemaVersion": 1,
    "scanId": "demo-a",
    "createdAt": "2026-12-12T14:32:00Z",
    "scope": {
      "region": "us-east-2",
      "exclusions": [
        "outside-region",
        "directory-buckets"
      ]
    },
    "rulesVersion": "c02-v1",
    "scoreVersion": "weighted-v1",
    "status": "COMPLETE",
    "score": 50,
    "coverage": 100,
    "provisional": false,
    "controls": [
      {
        "ruleId": "NUV-001",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No public bucket policy or collective ACL detected.",
        "findings": []
      },
      {
        "ruleId": "NUV-002",
        "status": "FAIL",
        "reasonCode": "VIOLATION",
        "evidenceSummary": "Administrative ports allow worldwide ingress.",
        "findings": [
          {
            "findingId": "demo-f1",
            "resourceRef": "2c91bb30",
            "severity": "HIGH",
            "summary": "SSH exposed to the internet",
            "remediationId": "NUV-002"
          },
          {
            "findingId": "demo-f2",
            "resourceRef": "2c91bb30",
            "severity": "HIGH",
            "summary": "RDP exposed to the internet",
            "remediationId": "NUV-002"
          }
        ]
      },
      {
        "ruleId": "NUV-003",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "Console users have an MFA device assigned.",
        "findings": []
      },
      {
        "ruleId": "NUV-004",
        "status": "FAIL",
        "reasonCode": "VIOLATION",
        "evidenceSummary": "An identity policy grants all actions on all resources without conditions.",
        "findings": [
          {
            "findingId": "demo-f0",
            "resourceRef": "974d8a12",
            "severity": "CRITICAL",
            "summary": "Unrestricted IAM permissions",
            "remediationId": "NUV-004"
          }
        ]
      },
      {
        "ruleId": "NUV-005",
        "status": "FAIL",
        "reasonCode": "VIOLATION",
        "evidenceSummary": "A volume has encryption disabled.",
        "findings": [
          {
            "findingId": "demo-f3",
            "resourceRef": "621f4a97",
            "severity": "MEDIUM",
            "summary": "Unencrypted EBS volume",
            "remediationId": "NUV-005"
          }
        ]
      },
      {
        "ruleId": "NUV-006",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "An active trail covers this region.",
        "findings": []
      }
    ]
  },
  "partial": {
    "schemaVersion": 1,
    "scanId": "demo-b",
    "createdAt": "2026-12-12T14:32:00Z",
    "scope": {
      "region": "us-east-2",
      "exclusions": [
        "outside-region",
        "directory-buckets"
      ]
    },
    "rulesVersion": "c02-v1",
    "scoreVersion": "weighted-v1",
    "status": "PARTIAL",
    "score": 38.89,
    "coverage": 61.11,
    "provisional": true,
    "controls": [
      {
        "ruleId": "NUV-001",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No public bucket policy or collective ACL detected.",
        "findings": []
      },
      {
        "ruleId": "NUV-002",
        "status": "FAIL",
        "reasonCode": "VIOLATION",
        "evidenceSummary": "Administrative ports allow worldwide ingress.",
        "findings": [
          {
            "findingId": "demo-f1",
            "resourceRef": "2c91bb30",
            "severity": "HIGH",
            "summary": "SSH exposed to the internet",
            "remediationId": "NUV-002"
          },
          {
            "findingId": "demo-f2",
            "resourceRef": "2c91bb30",
            "severity": "HIGH",
            "summary": "RDP exposed to the internet",
            "remediationId": "NUV-002"
          }
        ]
      },
      {
        "ruleId": "NUV-003",
        "status": "UNKNOWN",
        "reasonCode": "ACCESS_DENIED",
        "evidenceSummary": "Read permission was unavailable.",
        "findings": []
      },
      {
        "ruleId": "NUV-004",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-005",
        "status": "NOT_APPLICABLE",
        "reasonCode": "EMPTY_SCOPE",
        "evidenceSummary": "No applicable resources in scope.",
        "findings": []
      },
      {
        "ruleId": "NUV-006",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "An active trail covers this region.",
        "findings": []
      }
    ]
  },
  "clean": {
    "schemaVersion": 1,
    "scanId": "demo-c",
    "createdAt": "2026-12-12T14:32:00Z",
    "scope": {
      "region": "us-east-2",
      "exclusions": [
        "outside-region",
        "directory-buckets"
      ]
    },
    "rulesVersion": "c02-v1",
    "scoreVersion": "weighted-v1",
    "status": "COMPLETE",
    "score": 100,
    "coverage": 100,
    "provisional": false,
    "controls": [
      {
        "ruleId": "NUV-001",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No public bucket policy or collective ACL detected.",
        "findings": []
      },
      {
        "ruleId": "NUV-002",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No violation detected in the applicable configuration.",
        "findings": []
      },
      {
        "ruleId": "NUV-003",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "Console users have an MFA device assigned.",
        "findings": []
      },
      {
        "ruleId": "NUV-004",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No violation detected in the applicable configuration.",
        "findings": []
      },
      {
        "ruleId": "NUV-005",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "No violation detected in the applicable configuration.",
        "findings": []
      },
      {
        "ruleId": "NUV-006",
        "status": "PASS",
        "reasonCode": "VERIFIED",
        "evidenceSummary": "An active trail covers this region.",
        "findings": []
      }
    ]
  },
  "failed": {
    "schemaVersion": 1,
    "scanId": "demo-d",
    "createdAt": "2026-12-12T14:32:00Z",
    "scope": {
      "region": "us-east-2",
      "exclusions": [
        "outside-region",
        "directory-buckets"
      ]
    },
    "rulesVersion": "c02-v1",
    "scoreVersion": "weighted-v1",
    "status": "FAILED",
    "score": null,
    "coverage": 0,
    "provisional": true,
    "controls": [
      {
        "ruleId": "NUV-001",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-002",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-003",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-004",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-005",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      },
      {
        "ruleId": "NUV-006",
        "status": "ERROR",
        "reasonCode": "DEADLINE",
        "evidenceSummary": "The read timed out.",
        "findings": []
      }
    ]
  }
};
const labels = ["S3 public access","SSH & RDP exposure","Console MFA","Administrative access","EBS encryption","CloudTrail logging"];
const services = ["S3","EC2","IAM","IAM","EBS","CloudTrail"];
const descriptions = {
  "demo-f1": {
    "kind": "Security group",
    "evidence": "us-east-2 · Inbound TCP port 22 is open to 0.0.0.0/0. Reachability has not been tested.",
    "action": "Restrict administrative ingress to trusted sources.",
    "verify": "Check inbound rules again for worldwide IPv4 and IPv6 access to ports 22 and 3389."
  },
  "demo-f2": {
    "kind": "Security group",
    "evidence": "us-east-2 · Inbound TCP port 3389 is open to ::/0. Reachability has not been tested.",
    "action": "Restrict administrative ingress to trusted sources.",
    "verify": "Check inbound rules again for worldwide IPv4 and IPv6 access to ports 22 and 3389."
  },
  "demo-f0": {
    "kind": "Role",
    "evidence": "Global · An unconditional Allow statement includes Action * and Resource * in the same statement. Effective access depends on other policy layers.",
    "action": "Replace the broad grant with only the actions and resources required for this role. Review the change with the role owner.",
    "verify": "Check inline and attached policies again. Confirm that no unconditional global grant remains."
  },
  "demo-f3": {
    "kind": "Volume",
    "evidence": "us-east-2 · The volume reports Encrypted = false. Snapshot encryption was not assessed.",
    "action": "Plan a reviewed migration to encrypted storage with the data owner.",
    "verify": "Confirm that the replacement volume reports Encrypted = true."
  }
};
