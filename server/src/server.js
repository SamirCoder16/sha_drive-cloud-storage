import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { initDB } from "./configs/db.connection.js";

const PORT = process.env.PORT ?? 4000;

const startServer = async () => {
  try {
    await initDB();
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exitCode = 1;
    return;
  }

  const server = http.createServer(app);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
