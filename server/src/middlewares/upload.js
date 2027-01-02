import multer from "multer";

const storage = multer.memoryStorage();
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) ?? 5 * 1024 * 1024; // Default to 5MB if not set

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
});
