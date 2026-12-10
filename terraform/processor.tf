data "archive_file" "processor" {
  type        = "zip"
  source_dir  = "${path.module}/../functions/processor"
  output_path = "${path.module}/processor.zip"
}

resource "aws_lambda_function" "processor" {
  function_name    = "${var.project_name}-processor"
  role             = aws_iam_role.processor.arn
  runtime          = "nodejs24.x"
  handler          = "index.handler"
  filename         = data.archive_file.processor.output_path
  source_code_hash = data.archive_file.processor.output_base64sha256
  memory_size      = 256
  timeout          = 120

  environment {
    variables = {
      DB_CLUSTER_ARN = aws_rds_cluster.database.arn
      DB_SECRET_ARN  = aws_rds_cluster.database.master_user_secret[0].secret_arn
      DB_NAME        = aws_rds_cluster.database.database_name
      DYNAMODB_TABLE = aws_dynamodb_table.measurements.name
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.processor_logs,
    aws_iam_role_policy.processor_sqs,
    aws_iam_role_policy.processor_database,
    aws_iam_role_policy.processor_dynamodb
  ]

  tags = {
    Project = var.project_name
  }
}

resource "aws_cloudwatch_log_group" "processor" {
  name              = "/aws/lambda/${aws_lambda_function.processor.function_name}"
  retention_in_days = 7

  tags = {
    Project = var.project_name
  }
}

resource "aws_lambda_event_source_mapping" "processor" {
  event_source_arn = aws_sqs_queue.measurements.arn
  function_name    = aws_lambda_function.processor.arn

  batch_size                         = 10
  maximum_batching_window_in_seconds = 1
  function_response_types            = ["ReportBatchItemFailures"]

  enabled = true

  scaling_config {
    maximum_concurrency = 2
  }

  depends_on = [
    aws_iam_role_policy.processor_sqs
  ]
}
