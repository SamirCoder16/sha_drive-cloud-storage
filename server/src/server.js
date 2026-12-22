import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { initDB } from "./configs/db.connection.js";

const PORT = process.env.PORT ?? 4000;

// before starting the server, initialize the database
initDB().then(() => {
  const server = http.createServer(app);
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
