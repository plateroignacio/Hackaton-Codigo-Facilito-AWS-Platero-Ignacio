variable "name" { type = string }
variable "account" { type = string }
variable "email" {
  type      = string
  sensitive = true
}
resource "aws_sns_topic" "ops" { name = "${var.name}-ops" }
resource "aws_sns_topic_policy" "alarm" {
  arn = aws_sns_topic.ops.arn
  policy = jsonencode({ Version = "2012-10-17", Statement = [{
    Effect    = "Allow", Principal = { Service = "cloudwatch.amazonaws.com" }, Action = "sns:Publish", Resource = aws_sns_topic.ops.arn,
    Condition = { StringEquals = { "aws:SourceAccount" = var.account }, ArnLike = { "aws:SourceArn" = "arn:aws:cloudwatch:us-east-2:${var.account}:alarm:${var.name}-*" } }
  }] })
}
resource "aws_sns_topic_subscription" "ops" {
  topic_arn = aws_sns_topic.ops.arn
  protocol  = "email"
  endpoint  = var.email
}
resource "aws_cloudwatch_metric_alarm" "errors" {
  for_each            = toset(["scan", "read", "assist"])
  alarm_name          = "${var.name}-${each.key}-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = "${var.name}-${each.key}" }
  period              = 300
  evaluation_periods  = 1
  statistic           = "Sum"
  threshold           = 3
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.ops.arn]
}
