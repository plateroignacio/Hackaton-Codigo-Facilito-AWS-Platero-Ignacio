variable "bucket_name" { type = string }
resource "aws_s3_bucket" "bucket" {
  bucket        = var.bucket_name
  force_destroy = false
  lifecycle { prevent_destroy = true }
}
resource "aws_s3_bucket_public_access_block" "closed" {
  bucket                  = aws_s3_bucket.bucket.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
resource "aws_s3_bucket_versioning" "history" {
  bucket = aws_s3_bucket.bucket.id
  versioning_configuration { status = "Enabled" }
}
resource "aws_s3_bucket_server_side_encryption_configuration" "encrypted" {
  bucket = aws_s3_bucket.bucket.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}
locals {
  tls = { Sid = "RequireTLS", Effect = "Deny", Principal = "*", Action = "s3:*", Resource = [aws_s3_bucket.bucket.arn, "${aws_s3_bucket.bucket.arn}/*"], Condition = { Bool = { "aws:SecureTransport" = "false" } } }
}
resource "aws_s3_bucket_policy" "protected" {
  bucket     = aws_s3_bucket.bucket.id
  policy     = jsonencode({ Version = "2012-10-17", Statement = [local.tls] })
  depends_on = [aws_s3_bucket_public_access_block.closed]
}
