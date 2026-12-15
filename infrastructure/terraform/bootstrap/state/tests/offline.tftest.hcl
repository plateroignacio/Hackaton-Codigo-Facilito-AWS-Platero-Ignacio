mock_provider "aws" {}
run "protected" {
  command = plan
  variables {
    account_id  = join("", ["000000", "000000"])
    bucket_name = "nuvarkis-state-fixture"
  }
  assert {
    condition     = !aws_s3_bucket.bucket.force_destroy && aws_s3_bucket_public_access_block.closed.block_public_policy && aws_s3_bucket_versioning.history.versioning_configuration[0].status == "Enabled"
    error_message = "State must remain private, versioned and protected"
  }
}
