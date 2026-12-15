mock_provider "aws" {}
variables {
  account_id     = join("", ["000000", "000000"])
  web_bucket     = "nuvarkis-fixture-web"
  binding        = "00000000-0000-4000-8000-000000000000"
  login_domain   = "nuvarkis-test"
  ops_email      = "operator@example.invalid"
  key_versions   = { cursor = 1, reference = 2 }
  package_sha256 = filebase64sha256("../../../../.build/backend.zip")
}
run "closed" {
  command = plan
  assert {
    condition     = !var.scan_enabled && !var.routes_enabled && !var.site_enabled && var.model == ""
    error_message = "Closed by default"
  }
}
run "reject_profile" {
  command = plan
  variables { model = "us.amazon.nova-lite-v1:0" }
  expect_failures = [var.model]
}
run "reject_micro" {
  command = plan
  variables { model = "amazon.nova-micro-v1:0" }
  expect_failures = [var.model]
}
run "routes" {
  command = plan
  module { source = "../../modules/gateway" }
  variables {
    name      = "fixture"
    account   = var.account_id
    enabled   = true
    issuer    = "https://issuer.invalid"
    client_id = "test-client"
    aliases   = { for k in ["read", "scan", "assist"] : k => { invoke = "arn:aws:lambda:us-east-2:${var.account_id}:function:test:live", name = k, qualifier = "live" } }
  }
  assert {
    condition     = length(aws_apigatewayv2_route.route) == 6 && alltrue([for k, r in aws_apigatewayv2_route.route : r.authorization_type == "JWT" && length(r.authorization_scopes) == 1 && aws_lambda_permission.route[k].principal == "apigateway.amazonaws.com" && aws_lambda_permission.route[k].qualifier == "live"])
    error_message = "All six routes require JWT scopes and alias-only invocation"
  }
}
run "privileges" {
  command = plan
  module { source = "../../modules/runtime" }
  variables {
    name         = "fixture"
    account      = var.account_id
    tables       = { for k in ["audits", "quota"] : k => { name = k, arn = "arn:aws:dynamodb:us-east-2:${var.account_id}:table/${k}" } }
    issuer       = "https://issuer.invalid"
    client_id    = "test-client"
    zip          = "../../../../.build/backend.zip"
    digest       = var.package_sha256
    scan_enabled = true
    model        = "amazon.nova-lite-v1:0"
  }
  assert {
    condition     = alltrue([for k, r in aws_iam_role.fn : jsondecode(r.assume_role_policy).Statement[0].Principal.Service == "lambda.amazonaws.com" && aws_cloudwatch_log_group.fn[k].retention_in_days == 7])
    error_message = "Lambda trust and bounded logs required"
  }
  assert {
    condition = alltrue([for k, p in aws_iam_role_policy.fn : alltrue([for s in jsondecode(p.policy).Statement : alltrue([for a in s.Action :
      contains(concat(["logs:CreateLogStream", "logs:PutLogEvents", "dynamodb:UpdateItem"],
        k == "scan" ? ["dynamodb:PutItem", "s3:ListAllMyBuckets", "s3:GetBucketPolicyStatus", "s3:GetBucketAcl", "iam:ListUsers", "iam:GetLoginProfile", "iam:ListMFADevices", "iam:GetAccountAuthorizationDetails", "ec2:DescribeSecurityGroups", "ec2:DescribeVolumes", "cloudtrail:DescribeTrails", "cloudtrail:GetTrailStatus", "ssm:GetParameter"] : [],
        k == "read" ? ["dynamodb:GetItem", "dynamodb:Query", "ssm:GetParameter"] : [],
      k == "assist" ? ["dynamodb:GetItem", "bedrock:InvokeModel"] : []), a)
      && (a != "dynamodb:UpdateItem" || endswith(s.Resource, "table/quota"))
      && (a != "bedrock:InvokeModel" || s.Resource == "arn:aws:bedrock:us-east-2::foundation-model/amazon.nova-lite-v1:0")
    ])])])
    error_message = "Unapproved action or cross-function privilege"
  }
}

run "regional_stack" {
  command = plan
  variables {
    scan_enabled   = true
    routes_enabled = true
    site_enabled   = true
    model          = "amazon.nova-lite-v1:0"
  }
  assert {
    condition     = output.release == var.package_sha256
    error_message = "The reviewed package must be used"
  }
}
