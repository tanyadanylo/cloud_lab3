function processMeasurement(data) {
    let result = {};

    switch (data.sensor_type) {
        case "temperature":
            result = {
                fahrenheit: Number((data.value * 1.8 + 32).toFixed(2))
            };
            break;

        case "humidity":
            result = {
                is_anomaly: data.value < 40 || data.value > 60
            };
            break;

        case "light":
            let level;

            if (data.value < 200) {
                level = "low";
            } else if (data.value < 700) {
                level = "normal";
            } else {
                level = "high";
            }

            result = {
                light_level: level
            };
            break;

        default:
            throw new Error("Unknown sensor type");
    }

    return {
        ...data,
        processed_data: result
    };
}

module.exports = { processMeasurement };