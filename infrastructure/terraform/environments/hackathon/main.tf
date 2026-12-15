locals {
  name = "nuvarkis-hackathon"
  zip  = "${path.root}/../../../../.build/backend.zip"
}
module "data" {
  source = "../../modules/data"
  name   = local.name
}
module "identity" {
  source = "../../modules/identity"
  name   = local.name
  origin = module.hosting.origin
  domain = var.login_domain
}
module "runtime" {
  source       = "../../modules/runtime"
  name         = local.name
  account      = var.account_id
  tables       = module.data.tables
  issuer       = module.identity.issuer
  client_id    = module.identity.client_id
  binding      = var.binding
  scan_enabled = var.scan_enabled
  model        = var.model
  key_versions = var.key_versions
  zip          = local.zip
  digest       = var.package_sha256
}
module "gateway" {
  source    = "../../modules/gateway"
  name      = local.name
  account   = var.account_id
  issuer    = module.identity.issuer
  client_id = module.identity.client_id
  aliases   = module.runtime.aliases
  enabled   = var.routes_enabled
}
module "hosting" {
  source       = "../../modules/hosting"
  name         = local.name
  bucket_name  = var.web_bucket
  api_domain   = module.gateway.domain
  login_domain = module.identity.domain
  enabled      = var.site_enabled
}
module "monitoring" {
  source  = "../../modules/monitoring"
  name    = local.name
  account = var.account_id
  email   = var.ops_email
}
