import sql from "../configs/db.connection.js";
import { deleteMultipleFromStorage } from "../utils/s3Helper.js";

export const getFolderHirerchy = async (folderId, ownerId) => {
  const decendents = await sql.query(`
        SELECT id FROM folders
        WHERE ${folderId} = ANY(path::text[]) AND owner_id = ${ownerId}
      `);

  return [folderId, ...decendents.map((folder) => folder.id)];
};
export const adjustUserStorage = async (userId, dataBytes) => {
  const [user] = await sql.query(`
      UPDATE users SET storage_used = storage_used + ${dataBytes}, updated_at = NOW()
      WHERE id = ${userId}
      RETURNING storage_used
    `);
  return user ? user.storage_used : null;
};

export const cleanupShareLinks = async (fileIds = [], folderIds = []) => {
  if (fileIds.length == 0 && folderIds.length == 0) return;

  const allIds = [...fileIds, ...folderIds];
  await sql.query(`
      DELETE FROM share_links WHERE resource_id = ANY(${allIds}::uuid[])
    `);
};

export const softDeleteFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  const now = new Date();
  // Get all file ID's in hirerchy for share link cleanup
  const files = await sql.query(`
      SELECT id FROM files
      WHERE folder_id = ANY(${allFolderIds}::uuid[]) AND owner_id = ${ownerId} AND is_trashed = false
    `);

  const fileIDs = files.map((file) => file.id);
  await Promise.all([
    sql.query(
      `
      UPDATE folders SET is_trashed = $1, trashed_at = $2, updated_at = NOW()
        WHERE id = ANY(${allFolderIds}::uuid[]) AND owner_id = ${ownerId}
      `,
      [true, now],
    ),
    fileIDs.length > 0
      ? sql.query(
          `
      UPDATE files SET is_trashed = $1, trashed_at = $2, updated_at = NOW()
      WHERE id = ANY(${fileIDs}::uuid[]) AND owner_id = ${ownerId}
      `,
          [true, now],
        )
      : Promise.resolve(), // This Promise.resolve is if there is no file to update, we don't want to run an empty query and cause an error. So we just resolve the promise immediately.

    cleanupShareLinks(fileIDs, allFolderIds),
  ]);
};

export const restoreFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  await Promise.all([
    sql.query(`
        UPDATE folders SET is_trashed = false, trashed_at = NULL, updated_at = NOW()
        WHERE id = ANY(${allFolderIds}::uuid[]) AND owner_id = ${ownerId}
      `),
    sql.query(`
        UPDATE files SET is_trashed = false, trashed_at = NULL, updated_at = NOW()
        WHERE folder_id = ANY(${allFolderIds}::uuid[]) AND owner_id = ${ownerId}
      `),
  ]);
};

export const permanentlyDeleteFolderHirerchy = async (folderId, ownerId) => {
  const allFolderIds = await getFolderHirerchy(folderId, ownerId);

  const files = await sql.query(`
      SELECT id, s3_key, size FROM files
      WHERE folder_id = ANY(${allFolderIds}::uuid[]) AND owner_id = ${ownerId}
    `);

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
      ? sql.query(`
        DELETE FROM files WHERE id = ANY(${fileIds}::uuid[])
      `)
      : Promise.resolve(), // Delete files from database if there are any file IDs to delete
    sql.query(`
        DELET FROM folders WHERE id = ANY(${allFolderIds}::uuid[])
      `),
  ]);

  if (totalFreedSize > 0) {
    await adjustUserStorage(ownerId, -totalFreedSize);
  }
};
