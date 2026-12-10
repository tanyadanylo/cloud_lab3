const {
    RDSDataClient,
    ExecuteStatementCommand
} = require("@aws-sdk/client-rds-data");

const rds = new RDSDataClient({});

async function saveMeasurement(data) {
    const command = new ExecuteStatementCommand({
        resourceArn: process.env.DB_CLUSTER_ARN,
        secretArn: process.env.DB_SECRET_ARN,
        database: process.env.DB_NAME,

        sql: `
            INSERT INTO measurements (
                sensor_id,
                sensor_type,
                value,
                unit,
                latitude,
                longitude,
                measured_at,
                processed_data
            )
            VALUES (
                :sensor_id,
                :sensor_type,
                :value,
                :unit,
                :latitude,
                :longitude,
                :measured_at,
                :processed_data
            )
            ON DUPLICATE KEY UPDATE id = id
        `,

        parameters: [
            {
                name: "sensor_id",
                value: { stringValue: data.sensor_id }
            },
            {
                name: "sensor_type",
                value: { stringValue: data.sensor_type }
            },
            {
                name: "value",
                value: { doubleValue: data.value }
            },
            {
                name: "unit",
                value: { stringValue: data.unit }
            },
            {
                name: "latitude",
                value: { doubleValue: data.location.lat }
            },
            {
                name: "longitude",
                value: { doubleValue: data.location.lon }
            },
            {
                name: "measured_at",
                value: {
                    stringValue: new Date(data.measured_at)
                        .toISOString()
                        .slice(0, 23)
                        .replace("T", " ")
                }
            },
            {
                name: "processed_data",
                value: {
                    stringValue: JSON.stringify(data.processed_data)
                }
            }
        ]
    });

    await rds.send(command);
}

module.exports = { saveMeasurement };
