import sql from "../configs/db.connection.js";
import { emptyTrashHierarchy } from "../services/storage.service.js";

// get all trash items
export const getAllrashItems = async (req, res) => {
  try {
    const userId = req.user.id;
    // Fetch all trash items for the user
    const [trashFiles, trashFolders] = await Promise.all([
      // yo wssup . you know I obssesed with parallel
      sql.query(
        `
          SELECT * FROM files WHERE owner_id = $1 AND is_trashed = $2
          ORDER BY trashed_at DESC
        `,
        [userId, true],
      ),
      sql.query(
        `
          SELECT * FROM folders WHERE owner_id = $1 AND is_trashed = $2
          ORDER BY trashed_at DESC
        `,
        [userId, true],
      ),
    ]);

    res.status(200).json({
      success: true,
      message: "Trash items fetched successfully",
      data: {
        files: trashFiles.rows,
        folders: trashFolders.rows,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch trash items",
      data: null,
    });
  }
};

// empty all the trash items
export const emptyTrash = async (req, res) => {
  try {
    const userId = req.user.id;
    await emptyTrashHierarchy(userId);
    res.status(200).json({
      success: true,
      message: "Trash emptied successfully",
      data: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to empty trash",
      data: null,
    });
  }
};
