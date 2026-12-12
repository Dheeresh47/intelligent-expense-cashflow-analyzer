import { HttpError } from "./errorHandler.js";
import { verifyToken } from "../utils/token.js";

/** Require `Authorization: Bearer <jwt>`; sets req.userId. */
export const requireAuth = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Authentication required"));
  }
  try {
    req.userId = verifyToken(token).sub;
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
};
