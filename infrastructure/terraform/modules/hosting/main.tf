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
variable "name" { type = string }
variable "api_domain" { type = string }
variable "login_domain" { type = string }
variable "enabled" { type = bool }
resource "aws_amplify_app" "demo" {
  name                        = "${var.name}-demo"
  platform                    = "WEB"
  enable_auto_branch_creation = false
  enable_branch_auto_build    = false
  custom_headers = yamlencode({ customHeaders = [{ pattern = "**/*", headers = [
    { key = "Content-Security-Policy", value = "default-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'none'" },
    { key = "Referrer-Policy", value = "no-referrer" }
  ] }] })
}
resource "aws_amplify_branch" "manual" {
  app_id            = aws_amplify_app.demo.id
  branch_name       = "jury"
  enable_auto_build = false
}
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = var.name
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}
data "aws_cloudfront_cache_policy" "off" { name = "Managed-CachingDisabled" }
data "aws_cloudfront_cache_policy" "assets" { name = "Managed-CachingOptimized" }
data "aws_cloudfront_origin_request_policy" "api" { name = "Managed-AllViewerExceptHostHeader" }
resource "aws_cloudfront_origin_request_policy" "token" {
  name = "${var.name}-token"
  cookies_config { cookie_behavior = "none" }
  query_strings_config { query_string_behavior = "none" }
  headers_config {
    header_behavior = "whitelist"
    headers { items = ["Content-Type", "Origin"] }
  }
}
resource "aws_cloudfront_response_headers_policy" "web" {
  name = "${var.name}-headers"
  security_headers_config {
    content_security_policy {
      content_security_policy = "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"
      override                = true
    }
    content_type_options { override = true }
    referrer_policy {
      referrer_policy = "no-referrer"
      override        = true
    }
    strict_transport_security {
      access_control_max_age_sec = 31536000
      override                   = true
    }
  }
}
resource "aws_cloudfront_response_headers_policy" "private" {
  name = "${var.name}-private"
  custom_headers_config {
    items {
      header   = "Cache-Control"
      value    = "no-store"
      override = true
    }
  }
}
resource "aws_cloudfront_function" "token" {
  name    = "${var.name}-only-token"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = file("${path.module}/token.js")
}
resource "aws_cloudfront_distribution" "web" {
  enabled             = var.enabled
  default_root_object = "index.html"
  wait_for_deployment = true
  origin {
    domain_name              = aws_s3_bucket.bucket.bucket_regional_domain_name
    origin_id                = "web"
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }
  dynamic "origin" {
    for_each = { api = var.api_domain, token = var.login_domain }
    content {
      origin_id           = origin.key
      domain_name         = origin.value
      connection_attempts = 1
      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
        origin_read_timeout    = 30
      }
    }
  }
  default_cache_behavior {
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = data.aws_cloudfront_cache_policy.off.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.web.id
  }
  ordered_cache_behavior {
    path_pattern               = "/assets/*"
    target_origin_id           = "web"
    viewer_protocol_policy     = "https-only"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = data.aws_cloudfront_cache_policy.assets.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.web.id
    compress                   = true
  }
  dynamic "ordered_cache_behavior" {
    for_each = { api = "/v1/*", token = "/oauth2/token" }
    content {
      path_pattern               = ordered_cache_behavior.value
      target_origin_id           = ordered_cache_behavior.key
      viewer_protocol_policy     = "https-only"
      allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "POST", "DELETE"]
      cached_methods             = ["GET", "HEAD"]
      cache_policy_id            = data.aws_cloudfront_cache_policy.off.id
      origin_request_policy_id   = ordered_cache_behavior.key == "api" ? data.aws_cloudfront_origin_request_policy.api.id : aws_cloudfront_origin_request_policy.token.id
      response_headers_policy_id = aws_cloudfront_response_headers_policy.private.id
      dynamic "function_association" {
        for_each = ordered_cache_behavior.key == "token" ? [1] : []
        content {
          event_type   = "viewer-request"
          function_arn = aws_cloudfront_function.token.arn
        }
      }
    }
  }
  dynamic "custom_error_response" {
    for_each = toset(["400", "403", "404", "405", "414", "416", "500", "501", "502", "503", "504"])
    content {
      error_code            = tonumber(custom_error_response.key)
      error_caching_min_ttl = 0
    }
  }
  restrictions {
    geo_restriction { restriction_type = "none" }
  }
  viewer_certificate { cloudfront_default_certificate = true }
}
resource "aws_s3_bucket_policy" "web" {
  bucket = aws_s3_bucket.bucket.id
  policy = jsonencode({ Version = "2012-10-17", Statement = [local.tls, {
    Effect = "Allow", Principal = { Service = "cloudfront.amazonaws.com" }, Action = "s3:GetObject", Resource = "${aws_s3_bucket.bucket.arn}/*", Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.web.arn } }
  }] })
  depends_on = [aws_s3_bucket_public_access_block.closed]
}
output "origin" { value = "https://${aws_cloudfront_distribution.web.domain_name}" }
output "demo" { value = "https://${aws_amplify_branch.manual.branch_name}.${aws_amplify_app.demo.default_domain}" }
