const { processMeasurement } = require("./processing");
const { saveMeasurement } = require("./database");
const { saveRawMeasurement } = require("./dynamodb");

exports.handler = async (event) => {
    const batchItemFailures = [];

    for (const record of event.Records) {
        try {
            const measurement = JSON.parse(record.body);

            const processed = processMeasurement(measurement);

            await saveRawMeasurement(measurement);
            await saveMeasurement(processed);

            console.log("Processed measurement:", JSON.stringify(processed));

        } catch (error) {
            console.error("Processing error:", error.message);

            batchItemFailures.push({
                itemIdentifier: record.messageId
            });
        }
    }

    return {
        batchItemFailures
    };
};