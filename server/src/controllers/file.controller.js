import { fileTypeFromBuffer } from "file-type";
import sql from "../configs/db.connection.js";
import path from "node:path";
import crypto from "node:crypto";
import {
  getSignedFileUrl,
  uploadToStorage,
  validateStorageBucket,
} from "../utils/s3Helper.js";
import {
  adjustUserStorage,
  cleanupShareLinks,
  permanentDeleteFileRecord,
} from "../services/storage.service.js";

const SORT_MAP = {
  name_asc: "name ASC",
  name_desc: "name DESC",
  date_asc: "created_at ASC",
  date_desc: "created_at DESC",
  size_asc: "size ASC",
  size_desc: "size DESC",
};

// upload files

// Upload files
export const uploadFiles = async (req, res) => {
  const files = req.files || [];

  try {
    const userId = req.user.id;

    // 1. Validate uploaded files
    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
        data: null,
      });
    }

    validateStorageBucket();

    // 2. Validate target folder
    const folderId = req.body.folder_id || req.folder?.folderID;
    let targetFolderId = null;

    if (folderId && folderId !== "root") {
      const [folder] = await sql.query(
        `SELECT id FROM folders
         WHERE id = $1 AND owner_id = $2 AND is_trashed = $3`,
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

    // 3. Fetch user storage information
    const [user] = await sql.query(
      `SELECT storage_used, storage_limit
       FROM users WHERE id = $1`,
      [userId],
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: null,
      });
    }

    // 4. Check storage quota
    const totalNewBytes = files.reduce((total, file) => total + file.size, 0);

    if (
      Number(user.storage_used) + totalNewBytes >
      Number(user.storage_limit)
    ) {
      const limitGb = (Number(user.storage_limit) / 1024 ** 3).toFixed(1);

      return res.status(400).json({
        success: false,
        message: `Storage limit exceeded. Your storage limit is ${limitGb} GB.`,
        data: null,
      });
    }

    // 5. Upload files and save metadata
    const uploadResults = await Promise.allSettled(
      files.map(async (multerFile) => {
        if (!Buffer.isBuffer(multerFile.buffer)) {
          throw new Error("Uploaded file buffer is missing");
        }

        const fileExt = path.extname(multerFile.originalname);

        const randomString = crypto.randomBytes(8).toString("hex");

        const s3Key = `user/${userId}/${Date.now()}_${randomString}${fileExt}`;

        // Detect actual MIME type from file buffer
        const detected = await fileTypeFromBuffer(multerFile.buffer);

        const realMimeType =
          detected?.mime || multerFile.mimetype || "application/octet-stream";

        // Upload Buffer to Neon Object Storage
        await uploadToStorage(
          multerFile.buffer,
          s3Key,
          realMimeType,
          multerFile.buffer.length,
        );

        // Save file metadata in PostgreSQL
        const [row] = await sql.query(
          `
            INSERT INTO files (
              name,
              original_name,
              mime_type,
              size,
              s3_key,
              folder_id,
              owner_id
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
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

    // 6. Check failed uploads
    const failedUpload = uploadResults.find(
      (result) => result.status === "rejected",
    );

    if (failedUpload) {
      throw failedUpload.reason;
    }

    const createdFiles = uploadResults.map((result) => result.value);

    // 7. Update user's storage usage
    const updatedStorage = await adjustUserStorage(userId, totalNewBytes);

    // 8. Send response
    return res.status(201).json({
      success: true,
      message: "Files uploaded successfully",
      data: {
        files: createdFiles,
        storage_used: updatedStorage,
      },
    });
  } catch (error) {
    if (error.code === "STORAGE_CONFIG_ERROR") {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error uploading files",
      data: null,
    });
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
      targetFolder && targetFolder !== "null" && targetFolder !== "root"
        ? targetFolder
        : null;
    const searchTerm = typeof search === "string" ? search.trim() : "";
    const isSearch = searchTerm.length > 0;
    const pattern = `%${searchTerm}%`;

    const [rows, countRows] = await Promise.all([
      sql.query(
        `
          SELECT * FROM files
          WHERE owner_id = $1 AND is_trashed = false
          AND (($2::boolean = true AND name ILIKE $3) OR ($2::boolean = false AND folder_id IS NOT DISTINCT FROM $4))
          ORDER BY ${orderBy}
          LIMIT $5 OFFSET $6
        `,
        [req.user.id, isSearch, pattern, targetFolderId, limitNum, offset],
      ),
      sql.query(
        `
          SELECT count(*)::int AS total FROM files
          WHERE owner_id = $1 AND is_trashed = false
          AND (($2::boolean = true AND name ILIKE $3) OR ($2::boolean = false AND folder_id IS NOT DISTINCT FROM $4))
        `,
        [req.user.id, isSearch, pattern, targetFolderId],
      ),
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

    const [file] = await sql.query(
      `
        SELECT * FROM files WHERE id = $1 AND owner_id = $2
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
    console.log(error);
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
        WHERE id = $2 AND owner_id = $3 AND is_trashed = $4 RETURNING *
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

    await cleanupShareLinks([file.id], []);

    res.status(200).json({
      success: true,
      message: "File moved to trash successfully",
      data: {
        file: file,
      },
    });
  } catch (error) {
    console.log(error);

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
        SELECT id, size, s3_key FROM files WHERE id = $1 AND owner_id = $2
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
