import express from "express";
import {
  createFolder,
  getFolderById,
  getSubfolders,
  renameFolder,
  moveFolder,
  softDeleteFolder,
  restoreFolder,
} from "../controllers/folder.controller.js";
import {
  createFolderValidation,
  getFolderByIdValidation,
  getSubfoldersValidation,
} from "../middlewares/validation/folder.validation.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";

const folderRoute = express.Router();

folderRoute.post("/create", authGuard, createFolderValidation, createFolder);
folderRoute.get("/sub", authGuard, getSubfoldersValidation, getSubfolders);
folderRoute.get("/:id", getFolderByIdValidation, getFolderById);
folderRoute.patch("/:id/rename", authGuard, renameFolder);
folderRoute.patch("/:id/move", authGuard, moveFolder);
folderRoute.post("/:id/soft/delete", authGuard, softDeleteFolder);
folderRoute.post("/:id/restore", authGuard, restoreFolder);
folderRoute.delete("/:id/delete/permanent", authGuard, softDeleteFolder);

export default folderRoute;
