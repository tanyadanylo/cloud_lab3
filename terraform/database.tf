data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

resource "aws_db_subnet_group" "database" {
  name       = "${var.project_name}-db-subnets"
  subnet_ids = data.aws_subnets.default.ids

  tags = {
    Project = var.project_name
  }
}

resource "aws_security_group" "database" {
  name        = "${var.project_name}-db-sg"
  description = "Security group for Aurora database"
  vpc_id      = data.aws_vpc.default.id

  tags = {
    Project = var.project_name
  }
}

resource "aws_rds_cluster" "database" {
  cluster_identifier = "${var.project_name}-db"
  engine             = "aurora-mysql"
  engine_mode        = "provisioned"
  engine_version     = "8.0.mysql_aurora.3.10.6"

  database_name               = "smart_lamp"
  master_username             = "dbadmin"
  manage_master_user_password = true

  db_subnet_group_name   = aws_db_subnet_group.database.name
  vpc_security_group_ids = [aws_security_group.database.id]

  enable_http_endpoint = true
  storage_encrypted    = true

  serverlessv2_scaling_configuration {
    min_capacity             = 0
    max_capacity             = 1
    seconds_until_auto_pause = 300
  }

  backup_retention_period = 1
  skip_final_snapshot     = true
  deletion_protection     = false

  tags = {
    Project = var.project_name
  }
}

resource "aws_rds_cluster_instance" "database" {
  identifier         = "${var.project_name}-db-instance"
  cluster_identifier = aws_rds_cluster.database.id

  instance_class = "db.serverless"
  engine         = aws_rds_cluster.database.engine
  engine_version = aws_rds_cluster.database.engine_version

  publicly_accessible = false

  tags = {
    Project = var.project_name
  }
}