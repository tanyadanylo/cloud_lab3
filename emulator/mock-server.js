const http = require("node:http");

let received = 0;

const server = http.createServer((req, res) => {
    if (req.method !== "POST" ||
        req.url !== "/measurements") {
        res.writeHead(404);
        return res.end();
    }

    if (req.headers["x-api-key"] !== process.env.API_KEY) {
        res.writeHead(401);
        return res.end("Unauthorized");
    }

    let body = "";

    req.on("data", chunk => {
        body += chunk;
    });

    req.on("end", () => {
        try {
            const measurement = JSON.parse(body);

            received++;

            if (received <= 3 || received % 100 === 0) {
                console.log(`[${received}]`, measurement);
            }

            res.writeHead(202, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message_id: crypto.randomUUID()
            }));

        } catch (error) {
            res.writeHead(400);
            res.end("Invalid JSON");
        }
    });
});

server.listen(3000, () => {
    console.log("Mock receiver running on port 3000");
});