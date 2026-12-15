terraform {
  required_version = "= 1.17.3"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "= 6.75.0"
    }
  }
  backend "s3" { use_lockfile = true }
}

variable "account_id" {
  type      = string
  sensitive = true
  validation {
    condition     = can(regex("^[0-9]{12}$", var.account_id))
    error_message = "Provide the reviewed account outside Git."
  }
}

provider "aws" {
  region              = "us-east-2"
  allowed_account_ids = [var.account_id]
  default_tags {
    tags = { Project = "nuvarkis", Environment = "hackathon" }
  }
}
