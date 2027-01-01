import sql from "../configs/db.connection.js";
import path from "node:path";
import crypto from "node:crypto";
import { getSignedFileUrl, uploadToStorage } from "../utils/s3Helper.js";
import {
  adjustUserStorage,
  cleanupShareLinks,
  permanentDeleteFileRecord,
} from "../services/storage.service.js";
import fs from "fs";
import { fileTypeFromFile } from "file-type";
import fsp from "fs/promises";

const SORT_MAP = {
  name_asc: "name ASC",
  name_DESC: "name DESC",
  date_asc: "created_at ASC",
  date_DESC: "created_at DESC",
  size_asc: "size ASC",
  size_DESC: "size DESC",
};

// upload files
export const uploadFiles = async (req, res) => {
  const files = req.files || [];

  // Helper to always clean up Multer temp files from disk
  const cleanupTempFiles = async () => {
    await Promise.all(
      files.map((f) => (f.path ? fsp.unlink(f.path).catch(() => {}) : null)),
    );
  };

  try {
    const userId = req.user.id;

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
        data: null,
      });
    }

    const folderId = req.body.folder_id || req.folder?.folderID;
    let targetFolderId = null;

    // 1. Validate folder ONLY if uploading to a non-root folder
    if (folderId && folderId !== "root") {
      const [folder] = await sql.query(
        `SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3`,
        [folderId, userId, false],
      );

      if (!folder) {
        return res.status(404).json({
          success: false,
          message: "Target folder not found",
          data: null,
        });
      }

      targetFolderId = folder.id;
    }

    // 2. Check storage quota (runs for BOTH root and nested folders)
    const totalNewBytes = files.reduce((acc, file) => acc + file.size, 0);

    if (
      Number(req.user.storage_used) + totalNewBytes >
      Number(req.user.storage_limit)
    ) {
      const limitGb = (
        Number(req.user.storage_limit) /
        (1024 * 1024 * 1024)
      ).toFixed(1);

      return res.status(400).json({
        success: false,
        message: `Storage limit exceeded. You have reached your storage limit of ${limitGb} GB.`,
        data: null,
      });
    }

    // 3. Stream from disk to S3 and record in Neon Postgres in parallel
    const createdFiles = await Promise.all(
      files.map(async (multerFile) => {
        const fileExt = path.extname(multerFile.originalname);
        const randomString = crypto.randomBytes(8).toString("hex");
        const s3Key = `user/${userId}/${Date.now()}_${randomString}${fileExt}`;

        // Detect real binary MIME type (falls back to multerFile.mimetype for text/code)
        const detected = await fileTypeFromFile(multerFile.path);
        const realMimeType =
          detected?.mime || multerFile.mimetype || "application/octet-stream";

        // Stream from disk instead of multerFile.buffer
        const fileStream = fs.createReadStream(multerFile.path); // data into chunks from disk instead of ram buffer
        await uploadToStorage(fileStream, s3Key, realMimeType, multerFile.size);

        const [row] = await sql.query(
          `
            INSERT INTO files (name, original_name, mime_type, size, s3_key, folder_id, owner_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
          `,
          [
            multerFile.originalname,
            multerFile.originalname,
            realMimeType,
            multerFile.size,
            s3Key,
            targetFolderId,
            userId,
          ],
        );

        return row;
      }),
    );

    const updatedStorage = await adjustUserStorage(userId, totalNewBytes);

    return res.status(201).json({
      success: true,
      message: "Files uploaded successfully",
      data: {
        files: createdFiles,
        storage_used: updatedStorage,
      },
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading files",
      data: null,
    });
  } finally {
    // Always remove temp files from disk on success OR early return/error
    await cleanupTempFiles();
  }
};

// get files in folder
export const getFiles = async (req, res) => {
  try {
    const {
      folder,
      folder_id,
      search,
      sort = "name_asc",
      page = 1,
      limit = 20,
    } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1); // Ensure page is at least 1
    const limitNum = Math.min(20, Math.max(1, parseInt(limit, 10) || 20)); // Ensure limit is at least 1

    // offset based pagination
    const offset = (pageNum - 1) * limitNum;
    const orderBy = SORT_MAP[sort] || SORT_MAP.name_asc;

    const targetFolder = folder_id ?? folder;
    const targetFolderId =
      targetFolder || targetFolder === "null" || targetFolder === "root"
        ? null
        : targetFolder;

    const isSearch = Boolean(search.trim());
    const pattern = `%${search.trim()}%`;

    const [rows, countRows] = await Promise.all([
      sql.query(`
          SELECT * FROM files
          WHERE owner_id = ${req.user.id} AND is_trashed = false
          AND (${isSearch}::boolean = true AND name ILIKE ${pattern} OR ${isSearch}::boolean = false AND folder_id IS NOT DISTINCT FROM ${targetFolderId})
          ORDER BY ${orderBy}
          LIMIT ${limitNum} OFFSET ${offset}
        `),

      sql.quer(`
          SELECT count(*)::int AS total FROM files
          WHERE owner_id = ${req.user.id} AND is_trashed = false
          AND (${isSearch}::boolean = true AND name ILIKE ${pattern} OR ${isSearch}::boolean = false AND folder_id IS NOT DISTINCT FROM ${targetFolderId})
        `),
    ]);

    const totalFiles = countRows[0]?.total || 0;

    res.status(200).json({
      success: true,
      message: "Files fetched successfully",
      data: {
        files: rows,
        total: totalFiles,
        page: pageNum,
        limit: limitNum,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching files",
      data: null,
    });
  }
};

// get presigned url for file
export const getFilePreviewUrl = async (req, res) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: "File ID is required",
        data: null,
      });
    }

    const [file] = await sql.query(`
        SELECT * FROM files WHERE id = ${fileId} AND owner_id = ${userId}
      `);

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
        data: null,
      });
    }

    const downloadUrl = await getSignedFileUrl(file.s3_key); // URL valid for 5 hrs
    res.status(200).json({
      success: true,
      message: "File preview URL generated successfully",
      data: {
        file: file,
        preview_url: downloadUrl,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error generating file preview URL",
      data: null,
    });
  }
};

// rename file
export const renameFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;
    const { name } = req.body;

    if (!name.trim()) {
      return res.status(400).json({
        success: false,
        message: "File name cannot be empty",
        data: null,
      });
    }

    const [file] = await sql.query(
      `
        UPDATE files SET name = $1 , updated_at = NOW() WHERE id = $2 AND owner_id = $3 AND is_trashed = $4 RETURNING *
      `,
      [name.trim(), fileId, userId, false],
    );

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found or already trashed",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "File renamed successfully",
      data: {
        file: file,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

// move file to another folder
export const moveFile = async (req, res) => {
  try {
    const targetFolder = req.body.target_folder ?? req.body.targetFolder;
    const fileId = req.params.id;
    const userId = req.user.id;

    if (targetFolder) {
      const [destFolder] = await sql.query(
        `
          SELECT id FROM folders WHERE  id = $1 AND owner_id = $2 AND is_trashed = $3
        `,
        [targetFolder, userId, false],
      );

      if (!destFolder) {
        return res.status(404).json({
          success: false,
          message: "Target folder not found",
          data: null,
        });
      }
    }

    const [file] = await sql.query(
      `
        UPDATE files SET folder_id = $1, updated_at = NOW()
        WHERE id = $2 AND owner_id =  $3 AND is_trashed = $4 RETURNING *
      `,
      [targetFolder || null, fileId, userId, false],
    );

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found or already trashed",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "File moved successfully",
      data: {
        file: file,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

// softDelete file
export const softDeleteFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const [file] = await sql.query(
      `
        UPDATE files SET is_trashed = $1, updated_at = NOW()
        WHERE id = $2, AND owner_id = $3 AND is_trashed = $4 RETURNING *
      `,
      [true, fileId, userId, false],
    );

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found or already trashed",
        data: null,
      });
    }

    await cleanupShareLinks([file.id, []]);

    res.status(200).json({
      success: true,
      message: "File moved to trash successfully",
      data: {
        file: file,
      },
    });
  } catch (error) {
    res.status(500).json({
      succes: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

// restore file from trash
export const restoreFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const [file] = await sql.query(
      `
        UPDATE files SET is_trashed = $1, updated_at = NOW()
        WHERE id = $2 AND owner_id = $3 AND is_trashed = $4 RETURNING *
      `,
      [false, fileId, userId, true],
    );

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: "File restored successfully",
      data: {
        file: file,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};

// permanently delete file
export const permanentDeleteFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const [file] = await sql.query(
      `
        SELECT id, size FROM files WHERE id = $1 AND owner_id = $2
      `,
      [fileId, userId],
    );

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found",
        data: null,
      });
    }

    await permanentDeleteFileRecord(file, userId);
    res.status(200).json({
      success: true,
      message: "File permanently deleted successfully",
      data: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      data: null,
    });
  }
};
