mock_provider "aws" {}
run "gross" {
  command = plan
  variables {
    account_id = join("", ["000000", "000000"])
    recipient  = "notify@example.invalid"
  }
  assert {
    condition     = aws_budgets_budget.monthly.name == "NUVARKIS-Monthly-Budget" && tonumber(aws_budgets_budget.monthly.limit_amount) == 5 && length(aws_budgets_budget.monthly.notification) == 4
    error_message = "Monthly budget must retain four alerts"
  }
}
