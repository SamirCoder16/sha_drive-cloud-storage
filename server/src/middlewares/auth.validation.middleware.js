// authentication guard deaing token directly from cookie
import { verifyToken } from "../utils/manage.token.js";

export const authGuard = (req, res, next) => {
  const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "unauthorized",
      data: null,
    });
  }

  try {
    const decode = verifyToken(token);
    req.user = decode;

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "unauthorized",
      data: null,
    });
  }
};
