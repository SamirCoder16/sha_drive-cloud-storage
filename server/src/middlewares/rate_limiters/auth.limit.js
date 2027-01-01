import { rateLimit, ipKeyGenerator } from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "unknown";
    return `${ipKeyGenerator(req.ip)}:${email}`;
  },
  message: {
    success: false,
    message:
      "Too many failed login attempts for this account. Try again later.",
    data: null,
  },
});

export const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30, // shared IP (college Wi-Fi) ke liye overly strict nahi
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many registration attempts from this network. Try again later.",
    data: null,
  },
});
