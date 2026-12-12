import express from "express";
import { rateLimit } from "express-rate-limit";
import { register, login, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate, registerSchema, loginSchema } from "../middleware/validate.js";

const router = express.Router();

// Slow down password guessing; disabled under test so suites aren't throttled.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many attempts, try again later" },
});

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.get("/me", requireAuth, me);

export default router;
