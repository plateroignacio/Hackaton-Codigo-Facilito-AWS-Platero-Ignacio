variable "name" { type = string }
variable "account" { type = string }
variable "issuer" { type = string }
variable "client_id" { type = string }
variable "aliases" { type = map(object({ invoke = string, name = string, qualifier = string })) }
variable "enabled" { type = bool }
locals {
  api = jsondecode(file("${path.module}/../../../../contracts/openapi.json"))
  routes = merge([for path, methods in local.api.paths : {
    for verb, op in methods : "${upper(verb)} /v1${path}" => {
      fn    = path == "/scans" && verb == "post" ? "scan" : endswith(path, "/assistant") ? "assist" : "read"
      scope = "nuvarkis/${op.security[0].Cognito[0]}"
    }
  }]...)
  active = var.enabled ? local.routes : {}
}
resource "aws_apigatewayv2_api" "api" {
  name          = var.name
  protocol_type = "HTTP"
}
resource "aws_apigatewayv2_authorizer" "jwt" {
  api_id           = aws_apigatewayv2_api.api.id
  name             = "access"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]
  jwt_configuration {
    audience = [var.client_id]
    issuer   = var.issuer
  }
}
resource "aws_apigatewayv2_integration" "fn" {
  for_each               = var.aliases
  api_id                 = aws_apigatewayv2_api.api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = each.value.invoke
  integration_method     = "POST"
  payload_format_version = "2.0"
  timeout_milliseconds   = each.key == "scan" ? 29000 : 14000
}
resource "aws_lambda_permission" "route" {
  for_each       = local.active
  action         = "lambda:InvokeFunction"
  principal      = "apigateway.amazonaws.com"
  function_name  = var.aliases[each.value.fn].name
  qualifier      = var.aliases[each.value.fn].qualifier
  source_account = var.account
  source_arn     = "${aws_apigatewayv2_api.api.execution_arn}/$default/${replace(replace(each.key, " ", ""), "{id}", "*")}"
}
resource "aws_apigatewayv2_route" "route" {
  for_each             = local.active
  api_id               = aws_apigatewayv2_api.api.id
  route_key            = each.key
  authorization_type   = "JWT"
  authorizer_id        = aws_apigatewayv2_authorizer.jwt.id
  authorization_scopes = [each.value.scope]
  target               = "integrations/${aws_apigatewayv2_integration.fn[each.value.fn].id}"
  depends_on           = [aws_lambda_permission.route]
}
resource "aws_apigatewayv2_stage" "stage" {
  api_id      = aws_apigatewayv2_api.api.id
  name        = "$default"
  auto_deploy = true
  default_route_settings {
    throttling_burst_limit = 2
    throttling_rate_limit  = 1
  }
  dynamic "route_settings" {
    for_each = local.active
    content {
      route_key              = route_settings.key
      throttling_burst_limit = startswith(route_settings.key, "GET ") ? 4 : 2
      throttling_rate_limit  = startswith(route_settings.key, "GET ") ? 2 : 1
    }
  }
  depends_on = [aws_apigatewayv2_route.route]
}
output "domain" { value = trimprefix(aws_apigatewayv2_api.api.api_endpoint, "https://") }
