variable "name" { type = string }
variable "account" {
  type      = string
  sensitive = true
}
variable "tables" { type = map(object({ name = string, arn = string })) }
variable "issuer" { type = string }
variable "client_id" { type = string }
variable "binding" {
  type      = string
  sensitive = true
}
variable "scan_enabled" { type = bool }
variable "model" { type = string }
variable "zip" { type = string }
variable "digest" { type = string }
variable "key_versions" { type = object({ reference = number, cursor = number }) }
locals {
  fns = {
    scan   = { memory = 512, timeout = 27 }
    read   = { memory = 256, timeout = 8 }
    assist = { memory = 256, timeout = 12 }
  }
  keys   = { scan = "reference", read = "cursor" }
  prefix = "/${var.name}/"
  base = {
    NUVARKIS_ISSUER      = var.issuer
    NUVARKIS_CLIENT      = var.client_id
    NUVARKIS_RESOURCE    = "nuvarkis"
    NUVARKIS_TABLE       = var.tables.audits.name
    NUVARKIS_QUOTA_TABLE = var.tables.quota.name
  }
  inventory = [
    { Effect = "Allow", Action = ["s3:ListAllMyBuckets", "iam:ListUsers", "iam:GetAccountAuthorizationDetails", "cloudtrail:DescribeTrails"], Resource = "*" },
    { Effect = "Allow", Action = ["ec2:DescribeSecurityGroups", "ec2:DescribeVolumes"], Resource = "*", Condition = { StringEquals = { "aws:RequestedRegion" = "us-east-2" } } },
    { Effect = "Allow", Action = ["s3:GetBucketPolicyStatus", "s3:GetBucketAcl"], Resource = "arn:aws:s3:::*", Condition = { StringEquals = { "s3:ResourceAccount" = var.account } } },
    { Effect = "Allow", Action = ["iam:GetLoginProfile", "iam:ListMFADevices"], Resource = "arn:aws:iam::${var.account}:user/*" },
    { Effect = "Allow", Action = ["cloudtrail:GetTrailStatus"], Resource = "arn:aws:cloudtrail:*:${var.account}:trail/*" }
  ]
  access = { scan = ["dynamodb:PutItem"], read = ["dynamodb:Query", "dynamodb:GetItem"], assist = ["dynamodb:GetItem"] }
}
resource "aws_cloudwatch_log_group" "fn" {
  for_each          = local.fns
  name              = "/aws/lambda/${var.name}-${each.key}"
  retention_in_days = 7
}
resource "aws_iam_role" "fn" {
  for_each           = local.fns
  name               = "${var.name}-${each.key}"
  path               = "/${var.name}/"
  assume_role_policy = jsonencode({ Version = "2012-10-17", Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }] })
}
resource "aws_iam_role_policy" "fn" {
  for_each = local.fns
  role     = aws_iam_role.fn[each.key].id
  name     = "runtime"
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat([
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "arn:aws:logs:us-east-2:${var.account}:log-group:/aws/lambda/${var.name}-${each.key}:*" },
      { Effect = "Allow", Action = ["dynamodb:UpdateItem"], Resource = var.tables.quota.arn },
      { Effect = "Allow", Action = local.access[each.key], Resource = var.tables.audits.arn }
      ], each.key == "assist" ? [] : [{
        Effect = "Allow", Action = ["ssm:GetParameter"], Resource = "arn:aws:ssm:us-east-2:${var.account}:parameter${local.prefix}${local.keys[each.key]}"
      }], [for rule in local.inventory : rule if each.key == "scan" && var.scan_enabled],
      each.key == "assist" && var.model != "" ? [{
        Effect = "Allow", Action = ["bedrock:InvokeModel"], Resource = "arn:aws:bedrock:us-east-2::foundation-model/${var.model}"
    }] : [])
  })
}
resource "aws_lambda_function" "fn" {
  for_each         = local.fns
  function_name    = "${var.name}-${each.key}"
  role             = aws_iam_role.fn[each.key].arn
  handler          = "entry.${each.key}"
  runtime          = "python3.14"
  architectures    = ["x86_64"]
  memory_size      = each.value.memory
  timeout          = each.value.timeout
  filename         = var.zip
  source_code_hash = var.digest
  publish          = true
  environment {
    variables = merge(local.base,
      each.key == "scan" ? { NUVARKIS_SCAN_ENABLED = tostring(var.scan_enabled), NUVARKIS_TARGET_BINDING = var.binding } : {},
      each.key == "assist" ? { NUVARKIS_BEDROCK_MODEL = var.model, NUVARKIS_BEDROCK_REGION = "us-east-2" } : {
        NUVARKIS_KEY_PARAMETER                        = "${local.prefix}${local.keys[each.key]}:${var.key_versions[local.keys[each.key]]}"
    })
  }
  depends_on = [aws_iam_role_policy.fn, aws_cloudwatch_log_group.fn]
  lifecycle {
    precondition {
      condition     = try(filebase64sha256(var.zip) == var.digest, false)
      error_message = "Rebuild and review the exact Linux ZIP before planning."
    }
  }
}
resource "aws_lambda_alias" "live" {
  for_each         = local.fns
  name             = "live"
  function_name    = aws_lambda_function.fn[each.key].function_name
  function_version = aws_lambda_function.fn[each.key].version
}
output "aliases" {
  value = { for k, v in aws_lambda_alias.live : k => { invoke = v.invoke_arn, name = v.function_name, qualifier = v.name } }
}
