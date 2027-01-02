import express from "express";
import {
  createFolder,
  getFolderById,
  getSubfolders,
  renameFolder,
  moveFolder,
  softDeleteFolder,
  restoreFolder,
  permanentlyDeleteFolder,
} from "../controllers/folder.controller.js";
import {
  createFolderValidation,
  getFolderByIdValidation,
  getSubfoldersValidation,
} from "../middlewares/validation/folder.validation.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";

const folderRoute = express.Router();

folderRoute.post("/", authGuard, createFolderValidation, createFolder);
folderRoute.post("/create", authGuard, createFolderValidation, createFolder);
folderRoute.get("/", authGuard, getSubfoldersValidation, getSubfolders);
folderRoute.get("/sub", authGuard, getSubfoldersValidation, getSubfolders);
folderRoute.get("/:id", authGuard, getFolderByIdValidation, getFolderById);
folderRoute.patch("/:id/rename", authGuard, renameFolder);
folderRoute.patch("/:id/move", authGuard, moveFolder);
folderRoute.delete("/:id", authGuard, softDeleteFolder);
folderRoute.post("/:id/soft/delete", authGuard, softDeleteFolder);
folderRoute.post("/:id/restore", authGuard, restoreFolder);
folderRoute.delete("/:id/permanent", authGuard, permanentlyDeleteFolder);
folderRoute.delete("/:id/delete/permanent", authGuard, permanentlyDeleteFolder);

export default folderRoute;
