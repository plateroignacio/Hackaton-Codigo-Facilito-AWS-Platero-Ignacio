variable "name" { type = string }
resource "aws_dynamodb_table" "audits" {
  name         = "${var.name}-audits"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  range_key    = "SK"
  attribute {
    name = "PK"
    type = "S"
  }
  attribute {
    name = "SK"
    type = "S"
  }
  server_side_encryption { enabled = true }
  point_in_time_recovery {
    enabled                 = true
    recovery_period_in_days = 7
  }
  ttl {
    attribute_name = "expiresAt"
    enabled        = true
  }
  deletion_protection_enabled = true
  lifecycle { prevent_destroy = true }
}
resource "aws_dynamodb_table" "quota" {
  name         = "${var.name}-quota"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  attribute {
    name = "PK"
    type = "S"
  }
  server_side_encryption { enabled = true }
  ttl {
    attribute_name = "expiresAt"
    enabled        = true
  }
}
output "tables" {
  value = { audits = { name = aws_dynamodb_table.audits.name, arn = aws_dynamodb_table.audits.arn }, quota = { name = aws_dynamodb_table.quota.name, arn = aws_dynamodb_table.quota.arn } }
}
