import "dotenv/config";
import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import globalErrorHandler from "./middlewares/global.error.handler.js";
import authRoute from "./routes/auth.route.js";
import folderRoute from "./routes/folder.route.js";

const app = express();

// set cors headers
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.get("/health", (req, res) => {
  setTimeout(() => {
    res.json({ message: "No issues found. Server is healthy!" });
  }, 3000);
});

// buisness routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/folder", folderRoute);

// global error handler
app.use(globalErrorHandler);

export default app;
