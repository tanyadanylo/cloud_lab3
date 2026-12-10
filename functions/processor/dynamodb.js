const {
    DynamoDBClient,
    PutItemCommand
} = require("@aws-sdk/client-dynamodb");

const dynamodb = new DynamoDBClient({});

async function saveRawMeasurement(data) {
    await dynamodb.send(new PutItemCommand({
        TableName: process.env.DYNAMODB_TABLE,

        Item: {
            sensor_id: { S: data.sensor_id },
            sensor_type: { S: data.sensor_type },
            value: { N: String(data.value) },
            unit: { S: data.unit },
            location: {
                M: {
                    lat: { N: String(data.location.lat) },
                    lon: { N: String(data.location.lon) }
                }
            },
            measured_at: {
                S: new Date(data.measured_at).toISOString()
            }
        }
    }));
}

module.exports = { saveRawMeasurement };