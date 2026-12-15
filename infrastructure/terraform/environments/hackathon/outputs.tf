output "jury_url" { value = module.hosting.demo }
output "release" { value = var.package_sha256 }
output "private_configuration" {
  sensitive = true
  value     = { origin = module.hosting.origin, clientId = module.identity.client_id, domain = module.identity.domain }
}
