data "archive_file" "ingest" {
  type        = "zip"
  source_file = "${path.module}/../functions/ingest/index.js"
  output_path = "${path.module}/ingest.zip"
}

resource "aws_lambda_function" "ingest" {
  function_name = "${var.project_name}-ingest"
  role          = aws_iam_role.ingest.arn

  runtime = "nodejs24.x"
  handler = "index.handler"

  filename         = data.archive_file.ingest.output_path
  source_code_hash = data.archive_file.ingest.output_base64sha256

  memory_size = 256
  timeout     = 10

  environment {
    variables = {
      API_KEY   = var.api_key
      QUEUE_URL = aws_sqs_queue.measurements.url
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.ingest_logs,
    aws_iam_role_policy.ingest_sqs
  ]

  tags = {
    Project = var.project_name
  }
}

resource "aws_cloudwatch_log_group" "ingest" {
  name              = "/aws/lambda/${aws_lambda_function.ingest.function_name}"
  retention_in_days = 7

  tags = {
    Project = var.project_name
  }
}