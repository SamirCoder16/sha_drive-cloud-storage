import multer from "multer";
import os from "node:os";

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()), // Use the OS temporary directory for storing files
}); // here I use disktortoage  store files on disk
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) ?? 5 * 1024 * 1024; // Default to 5MB if not set

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
});
