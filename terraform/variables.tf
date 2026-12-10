variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "eu-north-1"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "smart-lamp-vr3"
}

variable "api_key" {
  description = "Secret API key for the ingest endpoint"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.api_key) >= 32
    error_message = "API key must contain at least 32 characters."
  }
}