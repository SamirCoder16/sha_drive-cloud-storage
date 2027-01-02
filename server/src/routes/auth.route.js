import express from "express";
import {
  getUserProfile,
  loginUser,
  logoutUser,
  registerUser,
} from "../controllers/auth.controller.js";
import {
  loginUserValidation,
  registerUserValidation,
} from "../middlewares/validation/auth.validation.js";
import { authGuard } from "../middlewares/auth.validation.middleware.js";
import {
  loginLimiter,
  registerLimiter,
} from "../middlewares/rate_limiters/auth.limit.js";

const authRoute = express.Router();

authRoute.post(
  "/register",
  registerLimiter,
  registerUserValidation,
  registerUser,
);
authRoute.post("/login", loginLimiter, loginUserValidation, loginUser);

// protected routes
authRoute.post("/logout", authGuard, logoutUser);
authRoute.get("/me", authGuard, getUserProfile);
authRoute.get("/profile", authGuard, getUserProfile);

export default authRoute;
