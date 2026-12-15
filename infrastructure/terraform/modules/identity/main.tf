variable "name" { type = string }
variable "origin" { type = string }
variable "domain" { type = string }
resource "aws_cognito_user_pool" "pool" {
  name                = var.name
  user_pool_tier      = "ESSENTIALS"
  deletion_protection = "ACTIVE"
  admin_create_user_config { allow_admin_create_user_only = true }
  mfa_configuration = "ON"
  software_token_mfa_configuration { enabled = true }
  password_policy {
    minimum_length                   = 14
    require_lowercase                = true
    require_uppercase                = true
    require_numbers                  = true
    require_symbols                  = true
    temporary_password_validity_days = 2
  }
  lifecycle { prevent_destroy = true }
}
resource "aws_cognito_user_pool_domain" "login" {
  user_pool_id          = aws_cognito_user_pool.pool.id
  domain                = var.domain
  managed_login_version = 1
}
resource "aws_cognito_resource_server" "api" {
  user_pool_id = aws_cognito_user_pool.pool.id
  name         = var.name
  identifier   = "nuvarkis"
  dynamic "scope" {
    for_each = toset(["scans:read", "scans:write", "analysis:write"])
    content {
      scope_name        = scope.value
      scope_description = scope.value
    }
  }
}
resource "aws_cognito_user_pool_client" "web" {
  name                                 = "${var.name}-web"
  user_pool_id                         = aws_cognito_user_pool.pool.id
  generate_secret                      = false
  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = aws_cognito_resource_server.api.scope_identifiers
  supported_identity_providers         = ["COGNITO"]
  explicit_auth_flows                  = ["ALLOW_REFRESH_TOKEN_AUTH"]
  prevent_user_existence_errors        = "ENABLED"
  enable_token_revocation              = true
  callback_urls                        = ["${var.origin}/callback.html"]
  logout_urls                          = ["${var.origin}/"]
  access_token_validity                = 5
  id_token_validity                    = 5
  refresh_token_validity               = 60
  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "minutes"
  }
}
output "issuer" { value = "https://${aws_cognito_user_pool.pool.endpoint}" }
output "client_id" { value = aws_cognito_user_pool_client.web.id }
output "domain" { value = "${var.domain}.auth.us-east-2.amazoncognito.com" }
