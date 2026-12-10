const config = {
    targetUrl: process.env.TARGET_URL,
    apiKey: process.env.API_KEY,
    durationSeconds: Number(process.env.DURATION_SECONDS || 300),

    sensors: [
        {
            id: "temperature-001",
            type: "temperature",
            unit: "°C",
            interval: Number(process.env.TEMPERATURE_INTERVAL || 100),
            min: 15,
            max: 35,
            location: {
                lat: 49.8397,
                lon: 24.0297
            }
        },
        {
            id: "humidity-001",
            type: "humidity",
            unit: "%",
            interval: Number(process.env.HUMIDITY_INTERVAL || 80),
            min: 30,
            max: 80,
            location: {
                lat: 49.8397,
                lon: 24.0297
            }
        },
        {
            id: "light-001",
            type: "light",
            unit: "lux",
            interval: Number(process.env.LIGHT_INTERVAL || 60),
            min: 0,
            max: 1000,
            location: {
                lat: 49.8397,
                lon: 24.0297
            }
        }
    ]
};

module.exports = config;