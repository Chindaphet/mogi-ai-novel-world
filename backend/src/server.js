import app from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.PORT, () => {
    console.log("----------------------------------");
    console.log("MOGI Backend Server Started");
    console.log(`Environment: ${env.NODE_ENV}`);
    console.log(`Port: ${env.PORT}`);
    console.log(`API URL: http://localhost:${env.PORT}${env.API_PREFIX}`);
    console.log("----------------------------------");
});

// Handle server startup errors
server.on("error", (error) => {
    console.error("Server failed to start:", error.message);
    process.exit(1);
});
