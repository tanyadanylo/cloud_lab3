resource "aws_sqs_queue" "measurements" {
  name                       = "${var.project_name}-measurements"
  fifo_queue                 = false
  visibility_timeout_seconds = 721
  message_retention_seconds  = 345600
  receive_wait_time_seconds  = 20
  sqs_managed_sse_enabled    = true

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.measurements_dlq.arn
    maxReceiveCount     = 3
  })

  tags = {
    Project = var.project_name
  }
}

resource "aws_sqs_queue" "measurements_dlq" {
  name                      = "${var.project_name}-measurements-dlq"
  message_retention_seconds = 1209600
  sqs_managed_sse_enabled   = true

  tags = {
    Project = var.project_name
  }
}