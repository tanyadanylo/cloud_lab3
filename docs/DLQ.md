# Dead Letter Queue (DLQ)

## 1. Налаштування

Для повідомлень, які не вдалося обробити, створено окрему чергу Amazon SQS — `smart-lamp-vr3-measurements-dlq`.

Налаштування в `terraform/sqs.tf`:

- `maxReceiveCount = 3` — максимальна кількість отримань повідомлення з основної черги перед перенаправленням у DLQ.
- `visibility_timeout_seconds = 721` — період недоступності отриманого повідомлення в основній черзі.
- `message_retention_seconds = 1209600` — зберігання повідомлень у DLQ протягом 14 днів.
- Шифрування повідомлень увімкнено.

У `processor.tf` налаштовано `ReportBatchItemFailures`, що дозволяє повторно доставляти окремі невдало оброблені повідомлення.

## 2. Тестування

Отримання адрес черг:

```powershell
cd D:\cloud_lab3\terraform

$queue = terraform output -raw queue_url
$dlq = terraform output -raw dlq_url
```

Надсилання некоректного повідомлення безпосередньо в основну чергу:

```powershell
aws sqs send-message --queue-url $queue --message-body "INVALID_TEST_MESSAGE" --region eu-north-1
```

Надсилання коректних вимірювань:

```powershell
cd D:\cloud_lab3

docker run --rm --env-file emulator/.env -e DURATION_SECONDS=5 smart-lamp-emulator:v2
```

Перевірка стану DLQ:

```powershell
aws sqs get-queue-attributes --queue-url $dlq --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible --region eu-north-1
```

Перегляд повідомлень:

```powershell
aws sqs receive-message --queue-url $dlq --max-number-of-messages 10 --visibility-timeout 120 --wait-time-seconds 2 --query "Messages[].{ID:MessageId,Body:Body}" --region eu-north-1 --no-cli-pager
```

## 3. Результати тестування

Некоректне повідомлення успішно перенаправлено в DLQ:

```json
{
    "ID": "443ad74e-9b61-4239-be3c-714c3a3c0a15",
    "Body": "INVALID_TEST_MESSAGE"
}
```

Інші повідомлення продовжували оброблятися незалежно від некоректного повідомлення.

Під час тестування до DLQ також потрапили деякі коректні вимірювання. У журналах обробника зафіксовано помилки відновлення Aurora Serverless після автоматичного призупинення.

## 4. Аналіз повідомлень DLQ

Розробник або адміністратор аналізує повідомлення DLQ та відповідні помилки в CloudWatch Logs.

Якщо причина помилки тимчасова, після її усунення повідомлення можна повторно надіслати в основну чергу. Некоректні повідомлення необхідно виправити або видалити.

DLQ запобігає нескінченним повторним спробам обробки проблемних повідомлень та дозволяє аналізувати причини збоїв.