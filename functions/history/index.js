const {
    RDSDataClient,
    ExecuteStatementCommand
} = require("@aws-sdk/client-rds-data");

const rds = new RDSDataClient({});

const {
    DynamoDBClient,
    QueryCommand
} = require("@aws-sdk/client-dynamodb");

const dynamodb = new DynamoDBClient({});

function response(statusCode, body) {
    return {
        statusCode,
        headers: {
            "Content-Type": "application/json; charset=utf-8"
        },
        body: JSON.stringify(body)
    };
}

function formatDate(value) {
    return new Date(value)
        .toISOString()
        .slice(0, 23)
        .replace("T", " ");
}

async function getRawHistory(sensorId, from, to, limit) {
    const result = await dynamodb.send(new QueryCommand({
        TableName: process.env.DYNAMODB_TABLE,

        KeyConditionExpression:
            "sensor_id = :id AND measured_at BETWEEN :from AND :to",

        ExpressionAttributeValues: {
            ":id": { S: sensorId },
            ":from": { S: new Date(from).toISOString() },
            ":to": { S: new Date(to).toISOString() }
        },

        ScanIndexForward: false,
        Limit: limit
    }));

    return (result.Items || []).map(item => ({
        sensor_id: item.sensor_id.S,
        sensor_type: item.sensor_type.S,
        value: Number(item.value.N),
        unit: item.unit.S,
        location: {
            lat: Number(item.location.M.lat.N),
            lon: Number(item.location.M.lon.N)
        },
        measured_at: item.measured_at.S
    }));
}

exports.handler = async (event) => {
    const sensorId = event.pathParameters?.sensor_id;
    const query = event.queryStringParameters || {};

    const from = query.from;
    const to = query.to;
    const limit = Number(query.limit ?? 100);

    const source = query.source || "mysql";

    if (!["mysql", "dynamodb"].includes(source)) {
    return response(400, { error: "Invalid source" });
    }

    if (!sensorId) {
        return response(400, { error: "Invalid sensor_id" });
    }

    if (
        !from || !to ||
        !Number.isFinite(Date.parse(from)) ||
        !Number.isFinite(Date.parse(to)) ||
        Date.parse(from) > Date.parse(to)
    ) {
        return response(400, { error: "Invalid time range" });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
        return response(400, { error: "Invalid limit" });
    }

    try {
        if (source === "dynamodb") {
        const measurements = await getRawHistory(
            sensorId, from, to, limit
        );

        return response(200, measurements);
    }
        const result = await rds.send(
            new ExecuteStatementCommand({
                resourceArn: process.env.DB_CLUSTER_ARN,
                secretArn: process.env.DB_SECRET_ARN,
                database: process.env.DB_NAME,

                sql: `
                    SELECT *
                    FROM measurements
                    WHERE sensor_id = :sensor_id
                      AND measured_at >= :from_time
                      AND measured_at <= :to_time
                    ORDER BY measured_at DESC
                    LIMIT :limit
                `,

                parameters: [
                    {
                        name: "sensor_id",
                        value: { stringValue: sensorId }
                    },
                    {
                        name: "from_time",
                        value: { stringValue: formatDate(from) }
                    },
                    {
                        name: "to_time",
                        value: { stringValue: formatDate(to) }
                    },
                    {
                        name: "limit",
                        value: { longValue: limit }
                    }
                ],

                formatRecordsAs: "JSON"
            })
        );

        const records = JSON.parse(
            result.formattedRecords || "[]"
        );

        const measurements = records.map(record => ({
            ...record,
            measured_at: new Date(
                record.measured_at.replace(" ", "T") + "Z"
            ).toISOString(),
            processed_data:
                typeof record.processed_data === "string"
                    ? JSON.parse(record.processed_data)
                    : record.processed_data
        }));

        return response(200, measurements);

    } catch (error) {
        console.error("History error:", error.message);
        return response(500, {
            error: "Failed to retrieve history"
        });
    }
};