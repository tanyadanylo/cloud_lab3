data "archive_file" "history" {
  type        = "zip"
  source_file = "${path.module}/../functions/history/index.js"
  output_path = "${path.module}/history.zip"
}

resource "aws_lambda_function" "history" {
  function_name    = "${var.project_name}-history"
  role             = aws_iam_role.history.arn
  runtime          = "nodejs24.x"
  handler          = "index.handler"
  filename         = data.archive_file.history.output_path
  source_code_hash = data.archive_file.history.output_base64sha256
  memory_size      = 256
  timeout          = 30

  environment {
    variables = {
      DB_CLUSTER_ARN = aws_rds_cluster.database.arn
      DB_SECRET_ARN  = aws_rds_cluster.database.master_user_secret[0].secret_arn
      DB_NAME        = aws_rds_cluster.database.database_name
      DYNAMODB_TABLE = aws_dynamodb_table.measurements.name
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.history_logs,
    aws_iam_role_policy.history_database,
    aws_iam_role_policy.history_dynamodb
  ]

  tags = {
    Project = var.project_name
  }
}

resource "aws_cloudwatch_log_group" "history" {
  name              = "/aws/lambda/${aws_lambda_function.history.function_name}"
  retention_in_days = 7

  tags = {
    Project = var.project_name
  }
}