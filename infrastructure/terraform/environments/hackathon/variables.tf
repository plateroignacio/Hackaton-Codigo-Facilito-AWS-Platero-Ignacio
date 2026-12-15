variable "web_bucket" { type = string }
variable "login_domain" { type = string }
variable "binding" {
  type      = string
  sensitive = true
  validation {
    condition     = can(regex("^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$", var.binding))
    error_message = "Supply a private stable UUIDv4 per audit target."
  }
}
variable "ops_email" {
  type      = string
  sensitive = true
}
variable "package_sha256" {
  type        = string
  description = "Reviewed base64 SHA256 of the immutable Linux backend ZIP"
}
variable "key_versions" {
  type = object({ reference = number, cursor = number })
  validation {
    condition     = alltrue([for n in values(var.key_versions) : n >= 1 && n == floor(n)])
    error_message = "Pin positive integer SSM versions."
  }
}
variable "scan_enabled" {
  type    = bool
  default = false
}
variable "routes_enabled" {
  type    = bool
  default = false
}
variable "site_enabled" {
  type    = bool
  default = false
}
variable "model" {
  type    = string
  default = ""
  validation {
    condition     = contains(["", "amazon.nova-lite-v1:0"], var.model)
    error_message = "Only direct regional Nova Lite is eligible."
  }
}
