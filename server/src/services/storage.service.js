import sql from "../configs/db.connection.js";
import {
  deleteFromStorage,
  deleteMultipleFromStorage,
} from "../utils/s3Helper.js";

export const getFolderHirerchy = async (folderId, ownerId) => {
  const decendents = await sql.query(
    `
      SELECT id FROM folders
      WHERE $1::uuid = ANY(path) AND owner_id = $2
    `,
    [folderId, ownerId],
  );

  return [folderId, ...decendents.map((folder) => folder.id)];
};
export const adjustUserStorage = async (userId, dataBytes) => {
  const [user] = await sql.query(
    `
      UPDATE users SET storage_used = storage_used + $1, updated_at = NOW()
      WHERE id = $2
      RETURNING storage_used
    `,
    [dataBytes, userId],
  );
  return user ? user.storage_used : null;
};

export const cleanupShareLinks = async (fileIds = [], folderIds = []) => {
  if (fileIds.length == 0 && folderIds.length == 0) return;

  const allIds = [...fileIds, ...folderIds];
  await sql.query(
    `DELETE FROM share_links WHERE resource_id = ANY($1::uuid[])`,
    [allIds],
  );
};

export const softDeleteFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  const now = new Date();
  // Get all file ID's in hirerchy for share link cleanup
  const files = await sql.query(
    `
      SELECT id FROM files
      WHERE folder_id = ANY($1::uuid[]) AND owner_id = $2 AND is_trashed = false
    `,
    [allFolderIds, ownerId],
  );

  const fileIDs = files.map((file) => file.id);
  await Promise.all([
    sql.query(
      `
      UPDATE folders SET is_trashed = $1, trashed_at = $2, updated_at = NOW()
        WHERE id = ANY($3::uuid[]) AND owner_id = $4
      `,
      [true, now, allFolderIds, ownerId],
    ),
    fileIDs.length > 0
      ? sql.query(
          `
      UPDATE files SET is_trashed = $1, trashed_at = $2, updated_at = NOW()
      WHERE id = ANY($3::uuid[]) AND owner_id = $4
      `,
          [true, now, fileIDs, ownerId],
        )
      : Promise.resolve(), // This Promise.resolve is if there is no file to update, we don't want to run an empty query and cause an error. So we just resolve the promise immediately.

    cleanupShareLinks(fileIDs, allFolderIds),
  ]);
};

export const restoreFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  await Promise.all([
    sql.query(
      `
        UPDATE folders SET is_trashed = false, trashed_at = NULL, updated_at = NOW()
        WHERE id = ANY($1::uuid[]) AND owner_id = $2
      `,
      [allFolderIds, ownerId],
    ),
    sql.query(
      `
        UPDATE files SET is_trashed = false, trashed_at = NULL, updated_at = NOW()
        WHERE folder_id = ANY($1::uuid[]) AND owner_id = $2
      `,
      [allFolderIds, ownerId],
    ),
  ]);
};

export const permanentlyDeleteFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  const files = await sql.query(
    `
      SELECT id, s3_key, size FROM files
      WHERE folder_id = ANY($1::uuid[]) AND owner_id = $2
    `,
    [allFolderIds, ownerId],
  );

  const s3_keys = files.map((file) => file.s3_key);
  const fileIds = files.map((file) => file.id);

  const totalFreedSize = files.reduce(
    (acc, file) => acc + Number(file.size),
    0,
  );

  await Promise.all([
    s3_keys.length > 0 ? deleteMultipleFromStorage(s3_keys) : Promise.resolve(), // Delete files from S3 storage if there are any keys to delete
    cleanupShareLinks(fileIds, allFolderIds),
    fileIds.length > 0
      ? sql.query(
          `DELETE FROM files WHERE id = ANY($1::uuid[])`,
          [fileIds],
        )
      : Promise.resolve(), // Delete files from database if there are any file IDs to delete
    sql.query(
      `DELETE FROM folders WHERE id = ANY($1::uuid[])`,
      [allFolderIds],
    ),
  ]);

  if (totalFreedSize > 0) {
    await adjustUserStorage(ownerId, -totalFreedSize);
  }
};

// Permanent delete a single file
export const permanentDeleteFileRecord = async (file, ownerId) => {
  await deleteFromStorage(file.s3_key);
  await Promise.all([
    cleanupShareLinks([file.id], []),
    sql.query(`DELETE FROM files WHERE id = $1`, [file.id]),
    adjustUserStorage(ownerId, -Number(file.size)),
  ]);
};

// Permanently empty user's trash
export const emptyTrashHierarchy = async (ownerId) => {
  const [trashedFiles, trashedFolders] = await Promise.all([
    sql.query(
      `
        SELECT id, s3_key, size FROM files WHERE owner_id = $1 AND is_trashed = $2
      `,
      [ownerId, true],
    ),
    sql.query(
      `
        SELECT id FROM folders WHERE owner_id = $1 AND is_trashed = $2
      `,
      [ownerId, true],
    ),
  ]);

  const s3Keys = trashedFiles.map((f) => f.s3_key);
  const totalFreedBytes = trashedFiles.reduce(
    (acc, file) => acc + Number(file.size),
    0,
  );
  const trashedFileIds = trashedFiles.map((f) => f.id);
  const trashedFolderIds = trashedFolders.map((f) => f.id);

  await Promise.all([
    s3Keys.length > 0 ? deleteMultipleFromStorage(s3Keys) : Promise.resolve(),
    cleanupShareLinks(trashedFileIds, trashedFolderIds),
    sql.query(
      `
        DELETE FROM files WHERE owner_id = $1 AND is_trashed = $2
      `,
      [ownerId, true],
    ),
    sql.query(
      `
        DELETE FROM folders WHERE owner_id = $1 AND is_trashed = $2
      `,
      [ownerId, true],
    ),
  ]);
  if (totalFreedBytes > 0) {
    await adjustUserStorage(ownerId, -totalFreedBytes);
  }
};
