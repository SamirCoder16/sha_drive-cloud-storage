import { validationResult } from "express-validator";
import sql from "../configs/db.connection.js";
import {
  createHashPassword,
  comparePassword,
} from "../utils/manage.password.js";
import { createToken } from "../utils/manage.token.js";

/**
 *  response format
 *  res.staus(staus_code).json ({
 *  success: true/false,
 *  message: "message",
 *  data: {},
 * })
 */

// register user
export const registerUser = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "validation error",
      data: null,
      error: error.array(),
    });
  }

  try {
    const { name, email, password } = req.body;

    const hashedPassword = await createHashPassword(password);
    const storageLimit = Number(
      process.env.MAX_STORAGE_PER_USER || 1073741824,
    ); // 1GB default limit

    const [user] = await sql.query(
      `INSERT INTO users (name, email, password, storage_limit) VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email, storage_used, storage_limit, created_at, updated_at`,
      [name, email, hashedPassword, storageLimit],
    );

    if (!user) {
      return res.status(409).json({
        success: false,
        message: "User already exists",
        data: null,
      });
    }

    const token = createToken({ id: user.id });

    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      success: true,
      message: "user created successfully",
      data: user,
    });
  } catch (error) {
    console.error("Error in registerUser:", error);
    res.status(500).json({
      success: false,
      message: "internal server error",
      data: null,
    });
  }
};

// login user
export const loginUser = async (req, res) => {
  const error = validationResult(req);
  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "validation error",
      data: null,
      error: error.array(),
    });
  }

  try {
    const { email, password } = req.body;

    const [user] = await sql.query(
      `SELECT id, name, email, password, storage_used, storage_limit FROM users WHERE email = $1`,
      [email],
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "invalid credentials",
        data: null,
      });
    }
    // Compare the provided password with the hashed password in the database
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "invalid credentials",
        data: null,
      });
    }
    // generate new token and send it in cookie
    const token = createToken({ id: user.id });
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      success: true,
      message: "login successful",
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        storage_used: user.storage_used,
        storage_limit: user.storage_limit,
      },
    });
  } catch (error) {
    console.error("Error in loginUser:", error);
    return res.status(500).json({
      success: false,
      message: "internal server error",
      data: null,
    });
  }
};

// logout user & clear cookie
export const logoutUser = async (_req, res) => {
  try {
    const isProduction = process.env.NODE_ENV === "production";
    res.clearCookie("token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 0,
    });
    res.status(200).json({
      success: true,
      message: "logout successful",
      data: null,
      error: null,
    });
  } catch (error) {
    console.error("Error in logoutUser:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to log out",
      data: null,
    });
  }
};

// get user profile
export const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const [user] = await sql.query(
      `SELECT id, name, email, storage_used, storage_limit, created_at, updated_at FROM users WHERE id = $1`,
      [userId],
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "user no longer exists",
        data: null,
        error: null,
      });
    }
    res.status(200).json({
      success: true,
      message: "user profile fetched successfully",
      data: user,
      error: null,
    });
  } catch (error) {
    console.error("Error in getUserProfile:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user profile",
      data: null,
    });
  }
};
