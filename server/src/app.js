import "dotenv/config";
import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import globalErrorHandler from "./middlewares/global.error.handler.js";
import authRoute from "./routes/auth.route.js";
import folderRoute from "./routes/folder.route.js";
import fileRouter from "./routes/file.route.js";
import trashRoute from "./routes/trash.route.js";
import shareLinksRoute from "./routes/share.links.route.js";

const app = express();

// set cors headers
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  }),
);

// middlewares for parsing request body and cookies
app.use(cookieParser());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));
// development logging
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.get("/health", (req, res) => {
  setTimeout(() => {
    res.json({ message: "No issues found. Server is healthy!" });
  }, 3000);
});

// business routes
app.use("/api/auth", authRoute);
app.use("/api/folder", folderRoute);
app.use("/api/file", fileRouter);
app.use("/api/trash", trashRoute);
app.use("/api/shares", shareLinksRoute);

// global error handler
app.use(globalErrorHandler);

export default app;
