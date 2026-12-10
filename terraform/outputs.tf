output "api_endpoint" {
  description = "Public URL of the measurements endpoint"
  value       = "${aws_apigatewayv2_api.ingest.api_endpoint}/measurements"
}

output "queue_url" {
  description = "SQS queue URL"
  value       = aws_sqs_queue.measurements.url
}

output "queue_name" {
  description = "SQS queue name"
  value       = aws_sqs_queue.measurements.name
}

output "ingest_function_name" {
  description = "Ingest Lambda function name"
  value       = aws_lambda_function.ingest.function_name
}

output "database_cluster_arn" {
  value = aws_rds_cluster.database.arn
}

output "database_secret_arn" {
  value = aws_rds_cluster.database.master_user_secret[0].secret_arn
}

output "database_name" {
  value = aws_rds_cluster.database.database_name
}

output "dlq_url" {
  value = aws_sqs_queue.measurements_dlq.url
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.measurements.name
}