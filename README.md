# Лабораторна робота №3 — Serverless-обробка даних IoT

## 1. Мета роботи

Побудувати serverless-систему для приймання, обробки, збереження та читання вимірювань IoT-датчиків із використанням хмарних сервісів AWS.

## 2. Архітектура системи

```mermaid
flowchart TD
    A[Sensor Emulator] -->|POST /measurements| B[API Gateway]
    B --> C[Lambda Ingest]
    C --> D[Amazon SQS]
    D --> E[Lambda Processor]
    D -->|Failed messages| F[Dead Letter Queue]
    E --> G[Aurora MySQL]
    E --> H[DynamoDB]
    B -->|GET history| I[Lambda History]
    I --> G
    I --> H
```

## 3. Використані технології

- Node.js — емулятор та Lambda-функції.
- Docker — контейнеризація емулятора.
- Amazon API Gateway — HTTP API.
- AWS Lambda — приймання, обробка та читання даних.
- Amazon SQS — черга повідомлень та DLQ.
- Amazon Aurora Serverless v2 (MySQL) — збереження оброблених вимірювань.
- Amazon DynamoDB — збереження початкових вимірювань.
- AWS Secrets Manager — збереження облікових даних БД.
- Amazon CloudWatch — журнали виконання функцій.
- AWS IAM — керування правами доступу.
- Terraform — розгортання хмарної інфраструктури.

## 4. Структура проєкту

```text
cloude_lab3/
├── emulator/
├── functions/
│   ├── ingest/
│   │   └── index.js
│   ├── processor/
│   │   ├── index.js
│   │   ├── processing.js
│   │   ├── database.js
│   │   └── dynamodb.js
│   └── history/
│       └── index.js
├── database/
│   └── schema.sql
├── terraform/
├── docs/
├── images/
└── README.md
```

## 5. Розгортання інфраструктури

Перед розгортанням необхідно авторизуватися в AWS та створити файл `emulator/.env` на основі `.env.example`, вказавши власний API-ключ довжиною щонайменше 32 символи.

У файлі `terraform/processor.tf` тимчасово встановити `enabled = false` для тригера SQS.

```powershell
cd terraform

$env:TF_VAR_api_key = (Get-Content ..\emulator\.env | Where-Object { $_ -match '^API_KEY=' }) -replace '^API_KEY=', ''

terraform init
terraform validate
terraform plan
terraform apply
```

Створення таблиці в MySQL:

```powershell
$dbArn = terraform output -raw database_cluster_arn
$secretArn = terraform output -raw database_secret_arn
$dbName = terraform output -raw database_name

aws rds-data execute-statement `
    --resource-arn $dbArn `
    --secret-arn $secretArn `
    --database $dbName `
    --sql file://../database/schema.sql `
    --region eu-north-1
```

Після створення таблиці встановити `enabled = true` для тригера SQS та виконати:

```powershell
terraform apply
```

Отримання актуальної адреси приймача:

```powershell
$api = terraform output -raw api_endpoint

(Get-Content ..\emulator\.env) -replace '^TARGET_URL=.*$', "TARGET_URL=$api" | Set-Content ..\emulator\.env
```

## 6. Запуск емулятора

```powershell
cd ..\emulator

docker build -t smart-lamp-emulator:v2 .

docker run --rm --env-file .env -e DURATION_SECONDS=300 smart-lamp-emulator:v2
```

Емулятор генерує вимірювання трьох типів датчиків: температури, вологості та освітленості.

## 7. HTTP API

Адреса приймача поточного розгортання:

`https://28zicju8u9.execute-api.eu-north-1.amazonaws.com/measurements`

Після повторного розгортання актуальну адресу можна отримати командою:

```powershell
terraform output -raw api_endpoint
```

| Метод | Маршрут | Призначення |
|---|---|---|
| POST | /measurements | Приймання вимірювань |
| GET | /sensors/{sensor_id}/history | Отримання історії |

Параметри запиту історії:

- `from` — початок часового діапазону.
- `to` — кінець часового діапазону.
- `limit` — максимальна кількість вимірювань.
- `source` — джерело даних (`mysql` або `dynamodb`).

## 8. Документація

- [Емулятор датчиків](emulator/README.md)
- [Приймання даних](docs/INGEST.md)
- [Обробка даних](docs/PROCESSING.md)
- [Збереження та читання історії](docs/DATA.md)
- [Dead Letter Queue](docs/DLQ.md)
- [NoSQL](docs/NOSQL.md)

## 9. Видалення інфраструктури

Після завершення роботи хмарні ресурси видаляються для уникнення додаткових витрат.

```powershell
cd D:\cloude_lab3\terraform

terraform destroy
terraform state list
```

Видалення інфраструктури також видаляє створені бази даних та черги.