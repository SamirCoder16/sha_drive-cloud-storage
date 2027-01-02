import express from "express";
import { emptyTrash, getAllrashItems } from "../controllers/trash.controller.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";

const trashRoute = express.Router();

trashRoute.get("/", authGuard, getAllrashItems);
trashRoute.post("/empty", authGuard, emptyTrash);
trashRoute.delete("/empty", authGuard, emptyTrash);

export default trashRoute;
