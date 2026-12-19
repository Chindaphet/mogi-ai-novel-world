import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 6616);
const HOST = "127.0.0.1";

app.use("/frontend", express.static(__dirname));

app.listen(PORT, HOST, () => {
    console.log("----------------------------------");
    console.log("MOGI Frontend Server Started");
    console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    console.log(`Port: ${PORT}`);
    console.log(`URL: http://${HOST}:${PORT}/frontend/index.html`);
    console.log("----------------------------------");
});
