import { validationResult } from "express-validator";
import sql from "../configs/db.connection.js";
import {
  permanentlyDeleteFolderHirerchy,
  restoreFolderHirerchy,
  softDeleteFolderHirerchy,
} from "../services/storage.service.js";

/**
 *  response format
 *  res.staus(staus_code).json ({
 *  success: true/false,
 *  message: "message",
 *  data: {},
 * })
 */

// create new folder controller
export const createFolder = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      data: null,
    });
  }

  try {
    const { name, parent, parent_id } = req.body;
    // name = folder name, parent = parent folder name, parent_id = parent folder id
    const userId = req.user.id;

    const targetParent = parent_id ?? parent;

    let folderPath = [];
    if (targetParent) {
      const [parentFolder] = await sql.query(
        `SELECT id, path FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3`,
        [targetParent, userId, false],
      );

      if (!parentFolder) {
        return res.status(404).json({
          success: false,
          message: "Parent folder not found",
          data: null,
        });
      }
      folderPath = [...(parentFolder.path || []), parentFolder.id];
    }

    // check duplicate folder in same parent
    const [existing] = await sql.query(
      `
        SELECT id FROM folders
        WHERE name = $1 AND parent_id IS NOT DISTINCT FROM ${targetParent || null} AND owner_id = $2 AND is_trashed = $3
      `,
      [name, userId, false],
    );
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Folder with the same name already exists in this location",
        data: null,
      });
    }

    const [folder] = await sql.query(
      `
        INSERT INTO folders (name, parent_id, owner_id, path)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `,
      [name, targetParent || null, userId, folderPath],
    );

    return res.status(201).json({
      success: true,
      message: "Folder created successfully",
      data: folder,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// 550e8400-e29b-41d4-a716-446655440000
// get subfolders controller
export const getSubfolders = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      data: null,
    });
  }
  try {
    const parent = req.query.parent_id ?? req.query.parent;
    const parentId = !parent || parent === "null" ? null : parent;
    const userId = req.user.id;

    const folders = await sql.query(
      `
        SELECT * FROM folders
        WHERE owner_id = $1 AND
        parent_id IS NOT DISTINCT FROM $2
        AND is_trashed = $3
        ORDER BY name ASC
      `,
      [userId, parentId, false],
    );

    return res.status(200).json({
      success: true,
      message: "Subfolders retrieved successfully",
      data: { folders },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// get folder by id controller
export const getFolderById = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      data: null,
    });
  }
  try {
    const folderId = req.params.id;
    const userId = req.user.id;

    if (!folderId) {
      return res.status(400).json({
        success: false,
        message: "Folder ID is required",
        data: null,
      });
    }

    const [folder] = await sql.query(
      `
        SELECT * FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
      [folderId, userId, false],
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
        data: null,
      });
    }

    const ancestorIds = folder.path || [];
    const ancestors =
      ancestorIds.length > 0
        ? await sql.query(
            `SELECT id , name FROM folders WHERE id = ANY($1::uuid[])`,
            [ancestorIds],
          )
        : [];

    // Create a map of ancestor folder IDs to their names for easy lookup when constructing the breadcrumb trail.
    const ancesrtorMap = new Map(ancestors.map((a) => [a.id, a.name]));
    const breadCrumbs = [
      { id: null, name: "My Drive" },
      ...ancestorIds.map((aid) => ({
        id: aid,
        name: ancesrtorMap.get(aid) ?? "",
      })),
      { id: folder.id, name: folder.name },
    ];

    return res.status(200).json({
      success: true,
      message: "Folder retrieved successfully",
      data: folder,
      breadcrumbs: breadCrumbs,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// update folder name controller
export const renameFolder = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      data: null,
    });
  }
  try {
    const userId = req.user.id;
    const folderId = req.params.id;
    const name = req.body.name;

    const [folder] = await sql.query(
      `
        UPDATE folders SET name = $1 , updated_at = NOW()
        WHERE id = $2 AND owner_id = $3 AND is_trashed = $4
        RETURNING *
      `,
      [name, folderId, userId, false],
    );
    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: "Folder renamed successfully",
      data: folder,
    });
  } catch (error) {
    console.error("Error renaming folder:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// move folder to another directory controller
export const moveFolder = async (req, res) => {
  try {
    const userId = req.user.id;
    const targetParent = req.body.parent_id ?? req.body.parent;
    const folderId = req.params.id;

    if (targetParent === folderId) {
      return res.status(400).json({
        success: false,
        message: "Cannot move folder into itself",
        data: null,
      });
    }

    const [folder] = await sql.query(
      `
        SELECT * FROM folders
        WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
      [folderId, userId, false],
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
        data: null,
      });
    }

    let newPath = [];

    if (targetParent) {
      const [targetFolder] = await sql.query(
        `
          SELECT * FROM folders
          WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
        `,
        [targetParent, userId, false],
      );

      if (!targetFolder) {
        return res.status(404).json({
          success: false,
          message: "Target parent folder not found",
          data: null,
        });
      }

      const targetPath = targetFolder.path || [];
      if (targetPath.includes(folderId)) {
        return res.status(400).json({
          success: false,
          message: "Cannot move folder into its own subfolder",
          data: null,
        });
      }

      newPath = [...targetPath, targetFolder.id];
    }

    await sql.query(
      `
        UPDATE folders SET parent_id = $1, path = $2, updated_at = NOW()
        WHERE id = $3
        `,
      [targetParent || null, newPath, folderId],
    );

    // Update all decendents' paths
    const decendents = await sql.query(
      `
        SELECT id, path FROM folders
        WHERE $1::uuid = ANY(path) AND owner_id = $2
      `,
      [folderId, userId],
    );

    if (decendents.length > 0) {
      await Promise.all(
        decendents.map((desc) => {
          const folderIndex = desc.path.findIndex((p) => p === folderId);
          const subPath =
            folderIndex != -1 ? desc.path.slice(folderIndex + 1) : [];
          const updatedPath = [...newPath, folderId, ...subPath];
          return sql.query(
            `
              UPDATE folders SET path = $1, updated_at = NOW()
              WHERE id = $2
            `,
            [updatedPath, desc.id],
          );
        }),
      );
    }

    const [updated] = await sql.query(
      `
        SELECT * FROM folders
        WHERE id = $1
      `,
      [folderId],
    );

    res.status(200).json({
      success: true,
      message: "Folder moved successfully",
      data: updated,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// soft delete folder (move to trash) controller
export const softDeleteFolder = async (req, res) => {
  try {
    const folderId = req.params.id || req.params.folderId;
    const userId = req.user.id;

    const [folder] = await sql.query(
      `
        SELECT id FROM folders
        WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
      [folderId, userId, false],
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
        data: null,
      });
    }

    await softDeleteFolderHirerchy(folderId, userId);

    res.status(200).json({
      success: true,
      message: "Folder moved to trash successfully",
      data: null,
    });
  } catch (error) {
    console.error("Error moving folder to trash:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// restore folder from trash controller
export const restoreFolder = async (req, res) => {
  try {
    const folderId = req.params.id || req.params.folderId;
    const userId = req.user.id;

    const [folder] = await sql.query(
      `
       SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
      [folderId, userId, true],
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found in trash",
        data: null,
      });
    }

    await restoreFolderHirerchy(folderId, userId);

    res.status(200).json({
      success: true,
      message: "Folder restored successfully",
      data: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};

// permanently delete folder & nested content controller
export const permanentlyDeleteFolder = async (req, res) => {
  try {
    const folderId = req.params.id || req.params.folderId;
    const userId = req.user.id;

    const [folder] = await sql.query(
      `
        SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
      [folderId, userId, true],
    );

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found in trash",
        data: null,
      });
    }

    await permanentlyDeleteFolderHirerchy(folderId, userId);
    res.status(200).json({
      success: true,
      message: "Folder permanently deleted successfully",
      data: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    });
  }
};
