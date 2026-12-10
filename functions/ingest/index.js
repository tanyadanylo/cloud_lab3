const {
    SQSClient,
    SendMessageCommand
} = require("@aws-sdk/client-sqs");

const sqs = new SQSClient({});

const allowedTypes = [
    "temperature",
    "humidity",
    "light"
];

function response(statusCode, body) {
    return {
        statusCode,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    };
}

function validateMeasurement(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return "Measurement must be an object";
    }

    if (typeof data.sensor_id !== "string" ||
        !data.sensor_id.trim()) {
        return "Invalid sensor_id";
    }

    if (!allowedTypes.includes(data.sensor_type)) {
        return "Invalid sensor_type";
    }

    if (!Number.isFinite(data.value)) {
        return "Invalid value";
    }

    if (typeof data.unit !== "string" ||
        !data.unit.trim()) {
        return "Invalid unit";
    }

    if (!data.location ||
        !Number.isFinite(data.location.lat) ||
        !Number.isFinite(data.location.lon) ||
        data.location.lat < -90 ||
        data.location.lat > 90 ||
        data.location.lon < -180 ||
        data.location.lon > 180) {
        return "Invalid location";
    }

    if (typeof data.measured_at !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(data.measured_at) ||
        !Number.isFinite(Date.parse(data.measured_at))) {
        return "Invalid measured_at: UTC ISO 8601 required";
    }

    return null;
}

exports.handler = async (event) => {
    const apiKey = event.headers?.["x-api-key"];

    if (!process.env.API_KEY || apiKey !== process.env.API_KEY) {
        return response(401, {
            error: "Unauthorized"
        });
    }

    let measurement;

    try {
        const body = event.isBase64Encoded
            ? Buffer.from(event.body, "base64").toString("utf8")
            : event.body;

        measurement = JSON.parse(body);
    } catch (error) {
        return response(400, {
            error: "Invalid JSON"
        });
    }

    const validationError = validateMeasurement(measurement);

    if (validationError) {
        return response(400, {
            error: validationError
        });
    }

    try {
        const result = await sqs.send(
            new SendMessageCommand({
                QueueUrl: process.env.QUEUE_URL,
                MessageBody: JSON.stringify(measurement)
            })
        );

        return response(202, {
            message_id: result.MessageId
        });

    } catch (error) {
        console.error("SQS error:", error);

        return response(500, {
            error: "Failed to enqueue measurement"
        });
    }
};
