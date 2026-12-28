import { body, query, param } from "express-validator";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const createFolderValidation = [
  // Folder name validation & sanitization (name , parent, parent_id )
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Folder name is required")
    .escape(), // Prevents XSS by escaping HTML characters

  body("parent")
    .trim()
    .optional({ nullable: true })
    .isString()
    .withMessage("Parent folder name must be a string")
    .escape(), // Prevents XSS by escaping HTML characters

  // parent_id is a UUID
  body("parent_id")
    .optional({ nullable: true })
    .isUUID()
    .withMessage("Parent folder ID must be a valid UUID"),
];

export const getSubfoldersValidation = [
  query("parent_id")
    .optional({ nullable: true })
    .custom((value) => {
      if (
        value === undefined ||
        value === null ||
        value === "" ||
        value === "null"
      ) {
        return true;
      }
      if (typeof value === "string" && UUID_V4_REGEX.test(value)) {
        return true;
      }
      throw new Error("Invalid parent_id UUID");
    }),
];

export const getFolderByIdValidation = [
  param("id")
    .notEmpty()
    .withMessage("Folder ID is required")
    .isUUID()
    .withMessage("Folder ID must be a valid UUID"),
];

export const renameFolderValidation = [
  
]
