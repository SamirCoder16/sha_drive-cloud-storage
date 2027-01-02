import sql from "../configs/db.connection.js";
import crypto from "node:crypto";
import { getSignedFileUrl } from "../utils/s3Helper.js";

// create share link
export const createShareLink = async (req, res) => {
  try {
    const userId = req.user.id;
    const resourceType = req.body.resourceType ?? req.body.resource_type;
    const resourceId = req.body.resourceId ?? req.body.resource_id;
    const { permission = "download", expiresAt, expires_at } = req.body;

    const targetExpiresAt = expiresAt ?? expires_at;
    if (!["file", "folder"].includes(resourceType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource type. Must be 'file' or 'folder'.",
        data: null,
      });
    }
    const [resource] =
      resourceType === "file"
        ? await sql.query(
            `
        SELECT id FROM files WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
      `,
            [resourceId, userId, false],
          )
        : await sql.query(
            `
          SELECT id FROM folders WHERE id = $1 AND owner_id = $2 AND is_trashed = $3
        `,
            [resourceId, userId, false],
          );

    if (!resource) {
      return res.status(404).json({
        success: false,
        message:
          "Resource not found or you do not have permission to share it.",
        data: null,
      });
    }

    // check the share link is already exists or not
    const [existing] = await sql.query(
      `
        SELECT * FROM share_links
        WHERE resource_type = $1 AND resource_id = $2 AND owner_id = $3
      `,
      [resourceType, resourceId, userId],
    );

    if (
      existing &&
      existing.expires_at &&
      new Date() > new Date(existing.expires_at)
    ) {
      await sql.query(
        `
          DELETE FROM share_links WHERE id = $1
        `,
        [existing.id],
      );
    } else if (existing) {
      return res.status(200).json({
        success: true,
        message: "Share link already exists.",
        data: {
          shareLink: {
            id: existing.id,
            token: existing.token,
          },
          expiresAt: existing.expires_at,
          permission: existing.permission,
        },
      });
    }

    const token = crypto.randomBytes(16).toString("hex");
    const [sharelink] = await sql.query(
      `
        INSERT INTO share_links (token, resource_type, resource_id, owner_id, permission, expires_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `,
      [token, resourceType, resourceId, userId, permission, targetExpiresAt],
    );

    return res.status(201).json({
      success: true,
      message: "Share link created successfully.",
      data: {
        shareLink: sharelink,
        is_existing: false,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create share link.",
      data: null,
    });
  }
};

// get user's share links
export const getUserShareLinks = async (req, res) => {
  const userId = req.user.id;
  try {
    const activeShareLinks = await sql.query(
      `
        SELECT sl.*,
  CASE
    WHEN sl.resource_type = 'file' THEN json_build_object(
      'id', f.id,
      'name', f.name,
      'mime_type', f.mime_type,
      'size', f.size
    )
    WHEN sl.resource_type = 'folder' THEN json_build_object(
      'id', fo.id,
      'name', fo.name
    )
  END AS resource
FROM share_links sl
LEFT JOIN files f
  ON sl.resource_type = 'file' AND f.id = sl.resource_id AND f.is_trashed = false
LEFT JOIN folders pf
  ON f.folder_id = pf.id
LEFT JOIN folders fo
  ON sl.resource_type = 'folder' AND fo.id = sl.resource_id AND fo.is_trashed = false
WHERE sl.owner_id = $1
  AND (
    (sl.resource_type = 'file' AND f.id IS NOT NULL AND (f.folder_id IS NULL OR pf.is_trashed = false))
    OR (sl.resource_type = 'folder' AND fo.id IS NOT NULL)
  )
ORDER BY sl.created_at DESC
          `,
      [userId],
    );

    return res.status(200).json({
      success: true,
      message: "Share links retrieved successfully.",
      data: {
        share_links: activeShareLinks,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve share links.",
      data: null,
    });
  }
};

// access share item by token
export const accessShareLink = async (req, res) => {
  try {
    const { token } = req.params;
    const [shareLink] = await sql.query(
      `
        SELECT * FROM share_links WHERE token = $1
      `,
      [token],
    );

    if (!shareLink) {
      return res.status(404).json({
        success: false,
        message: "Share link not found.",
        data: null,
      });
    }

    // check expire
    if (shareLink.expires_at && new Date() > new Date(shareLink.expires_at)) {
      return res.status(410).json({
        success: false,
        message: "Share link has expired.",
        data: null,
      });
    }

    await sql.query(
      `
        UPDATE share_links SET access_count = access_count + 1 WHERE id = $1
      `,
      [shareLink.id],
    );

    const [owner] = await sql.query(
      `
        SELECT id, name, email FROM users WHERE id = $1
      `,
      [shareLink.owner_id],
    );

    if (shareLink.resource_type === "file") {
      const [file] = await sql.query(
        `
         SELECT * FROM files WHERE id = $1
        `,
        [shareLink.resource_id],
      );
      if (!file || file.is_trashed) {
        return res.status(404).json({
          success: false,
          message: "File is no longer available.",
          data: null,
        });
      }

      if (file.folder_id) {
        const [parentFolder] = await sql.query(
          `
            SELECT is_trashed FROM  folders WHERE id = $1
          `,
          [file.folder_id],
        );

        if (!parentFolder || parentFolder.is_trashed) {
          return res.status(404).json({
            success: false,
            message: "File is no longer available.",
            data: null,
          });
        }
      }

      const downloadUrl = await getSignedFileUrl(file.s3_key);
      return res.status(200).json({
        success: true,
        message: "Share link accessed successfully.",
        data: {
          resource_type: "file",
          file,
          url: downloadUrl,
          permission: shareLink.permission,
          owner,
        },
      });
    }

    const [folder] = await sql.query(
      `
        SELECT * FROM folders WHERE id = $1
      `,
      [shareLink.resource_id],
    );

    if (!folder || folder.is_trashed) {
      return res.status(404).json({
        success: false,
        message: "Folder is no longer available.",
        data: null,
      });
    }

    const [subfolders, files] = await Promise.all([
      sql.query(
        `
          SELECT id, name, parent_id, created_at FROM folders WHERE parent_id = $1 AND is_trashed = $2
        `,
        [folder.id, false],
      ),
      sql.query(
        `
          SELECT * FROM files WHERE folder_id = $1 AND is_trashed = $2
        `,
        [folder.id, false],
      ),
    ]);

    const filesWithUrls = await Promise.all(
      files.map(async (f) => ({
        ...f,
        url: await getSignedFileUrl(f.s3_key),
      })),
    );

    return res.status(200).json({
      success: true,
      message: "Share link accessed successfully.",
      data: {
        resource_type: "folder",
        folder,
        subfolders,
        files: filesWithUrls,
        permission: shareLink.permission,
        owner,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to access share link.",
      data: null,
    });
  }
};

// delete share link
export const deleteShareLink = async (req, res) => {
  try {
    const [shareLink] = await sql.query(
      `
        DELETE FROM share_links WHERE id = $1 AND owner_id = $2 RETURNING *
      `,
      [req.params.id, req.user.id],
    );
    if (!shareLink) {
      return res.status(404).json({
        success: false,
        message: "Share link not found.",
        data: null,
      });
    }
    return res.status(200).json({
      success: true,
      message: "Share link deleted successfully.",
      data: shareLink,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete share link.",
      data: null,
    });
  }
};
