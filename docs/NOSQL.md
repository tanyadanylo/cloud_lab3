# Збереження даних у NoSQL

## 1. Структура таблиці

Для збереження початкових вимірювань використовується Amazon DynamoDB.

Таблиця `smart-lamp-vr3-raw-measurements` має такі ключі:

- Partition Key — `sensor_id`.
- Sort Key — `measured_at`.

Така структура дозволяє отримувати вимірювання конкретного датчика за заданим часовим діапазоном.

Lambda Processor зберігає початкові вимірювання в DynamoDB, а оброблені — в Aurora MySQL.

## 2. Отримання історії

Для вибору джерела даних використовується параметр `source`:

- `source=mysql` — оброблені вимірювання.
- `source=dynamodb` — початкові вимірювання.

За замовчуванням використовується MySQL.

Команди для демонстрації:

```powershell
cd D:\cloude_lab3\terraform

$apiBase = (terraform output -raw api_endpoint) -replace '/measurements$', ''

$from = (Get-Date).ToUniversalTime().AddHours(-1).ToString("yyyy-MM-ddTHH:mm:ssZ")
$to = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

$result = Invoke-WebRequest -UseBasicParsing -Uri "$apiBase/sensors/temperature-001/history?from=$from&to=$to&limit=3&source=dynamodb"

$result.StatusCode
$result.Content
```

Для читання даних із MySQL:

```powershell
$result = Invoke-WebRequest -UseBasicParsing -Uri "$apiBase/sensors/temperature-001/history?from=$from&to=$to&limit=3&source=mysql"

$result.StatusCode
$result.Content
```

## 3. Порівняння реляційної та нереляційної баз даних

| Критерій | Aurora MySQL | DynamoDB |
|---|---|---|
| Структура | Таблиця з визначеною схемою | Елементи з гнучкою структурою |
| Запити | SQL | Query, Scan |
| Пошук за датчиком і часом | Складений індекс | Partition Key та Sort Key |
| Складні запити | Підтримка JOIN, агрегацій та різних умов | Запити переважно орієнтовані на ключі |
| Масштабування | Автоматична зміна обчислювальної потужності | Автоматичне масштабування пропускної здатності в режимі On-Demand |

DynamoDB зручна для збереження великої кількості початкових вимірювань та отримання історії за ключами. MySQL зручніша для складних запитів, агрегації та аналізу оброблених даних.

## 4. Результати тестування

Емулятор запущено на 15 секунд.

Отримані результати:

- Надіслано повідомлень: 575.
- Помилок надсилання: 0.
- Збережено записів у DynamoDB: 575.
- HTTP-статус запиту історії: 200 OK.
- Отримано три початкові вимірювання відповідно до параметра `limit=3`.