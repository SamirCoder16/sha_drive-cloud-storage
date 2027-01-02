import express from "express";
import {
  getFilePreviewUrl,
  getFiles,
  uploadFiles,
  renameFile,
  moveFile,
  softDeleteFile,
  permanentDeleteFile,
  restoreFile,
} from "../controllers/file.controller.js";
import { upload } from "../middlewares/upload.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";

const fileRouter = express.Router();

fileRouter.post("/upload", authGuard, upload.array("files", 10), uploadFiles);
fileRouter.get("/", authGuard, getFiles); // /api/files?folder_id=123&search=filename&sort=name_asc&page=1&limit=10
fileRouter.get("/:id/preview", authGuard, getFilePreviewUrl);
fileRouter.patch("/:id/rename", authGuard, renameFile);
fileRouter.patch("/:id/move", authGuard, moveFile);
fileRouter.delete("/:id", authGuard, softDeleteFile);
fileRouter.patch("/:id/restore", authGuard, restoreFile);
fileRouter.post("/:id/restore", authGuard, restoreFile);
fileRouter.delete("/:id/permanent", authGuard, permanentDeleteFile);

export default fileRouter;
