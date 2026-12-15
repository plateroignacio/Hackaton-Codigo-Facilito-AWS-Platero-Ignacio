variable "recipient" {
  type      = string
  sensitive = true
  validation {
    condition     = can(regex("^[^ @]+@[^ @]+[.][^ @]+$", var.recipient))
    error_message = "Provide a private verified notification address."
  }
}
resource "aws_budgets_budget" "monthly" {
  name         = "NUVARKIS-Monthly-Budget"
  budget_type  = "COST"
  limit_amount = "5"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"
  cost_types {
    include_credit = false
    include_refund = false
  }
  dynamic "notification" {
    for_each = { actual50 = 50, actual80 = 80, actual100 = 100, forecast = 100 }
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = notification.key == "forecast" ? "FORECASTED" : "ACTUAL"
      subscriber_email_addresses = [var.recipient]
    }
  }
  lifecycle { prevent_destroy = true }
}
