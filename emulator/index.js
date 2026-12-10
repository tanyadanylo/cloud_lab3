const config = require("./config");

let sent = 0;
let errors = 0;
let running = true;

const pending = new Set();
const timers = [];

function validateConfig() {
    if (!config.targetUrl || !config.apiKey) {
        throw new Error("TARGET_URL and API_KEY are required");
    }

    if (!Number.isFinite(config.durationSeconds) ||
        config.durationSeconds <= 0) {
        throw new Error("Invalid duration");
    }

    for (const sensor of config.sensors) {
        if (!Number.isInteger(sensor.interval) ||
            sensor.interval < 20 || sensor.interval > 100) {
            throw new Error(`Invalid interval: ${sensor.id}`);
        }
    }
}


function generateMeasurement(sensor) {
    const value =
        Math.random() * (sensor.max - sensor.min) + sensor.min;

    return {
        sensor_id: sensor.id,
        sensor_type: sensor.type,
        value: Number(value.toFixed(2)),
        unit: sensor.unit,
        location: sensor.location,
        measured_at: new Date().toISOString()
    };
}

async function sendMeasurement(sensor) {
    const measurement = generateMeasurement(sensor);
    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(config.targetUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": config.apiKey
                },
                body: JSON.stringify(measurement),
                signal: AbortSignal.timeout(5000)
            });

            if (response.status === 202) {
                sent++;
                return;
            }

            const retryable = [429, 500, 502, 503, 504]
                .includes(response.status);

            if (!retryable || attempt === maxRetries) {
                throw new Error(`HTTP ${response.status}`);
            }

        } catch (error) {
            if (attempt === maxRetries ||
                error.message.startsWith("HTTP ")) {
                errors++;
                console.error(`[${sensor.id}] ${error.message}`);
                return;
            }
        }

        const delay = 200 * Math.pow(2, attempt)
            + Math.random() * 100;

        await new Promise(resolve => setTimeout(resolve, delay));
    }
}

function startSensor(sensor) {
    const timer = setInterval(() => {
        if (!running) return;

        const request = sendMeasurement(sensor);
        pending.add(request);

        request.finally(() => pending.delete(request));
    }, sensor.interval);

    timers.push(timer);

    console.log(
        `Started ${sensor.id}: ${sensor.interval} ms`
    );
}


function printStats() {
    console.log(
        `[STATS] Sent: ${sent} | Errors: ${errors} | Pending: ${pending.size}`
    );
}

async function stop() {
    if (!running) return;

    running = false;

    timers.forEach(clearInterval);
    clearTimeout(stopTimer);

    await Promise.allSettled([...pending]);

    console.log("\nEmulator stopped");
    printStats();
}

validateConfig();

console.log("Starting sensor emulator...");

config.sensors.forEach(startSensor);

timers.push(setInterval(printStats, 5000));

const stopTimer = setTimeout(
    stop,
    config.durationSeconds * 1000
);

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
