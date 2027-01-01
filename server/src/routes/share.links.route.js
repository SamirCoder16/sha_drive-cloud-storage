import express from "express";
import { accessShareLink, createShareLink, deleteShareLink, getUserShareLinks } from "../controllers/share.controller.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";

const shareLinksRoute = express.Router();

shareLinksRoute.get("/access/:token", accessShareLink);

shareLinksRoute.post("/", authGuard, createShareLink);
shareLinksRoute.get("/", authGuard, getUserShareLinks);
shareLinksRoute.delete("/:id", authGuard, deleteShareLink);

export default shareLinksRoute;
