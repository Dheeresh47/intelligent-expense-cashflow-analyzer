import express from "express";
import cors from "cors";
import transactionRoutes from "./routes/transactionRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import { requireAuth } from "./middleware/auth.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Behind a hosting proxy (Render, etc.) the client IP comes from X-Forwarded-For;
// without this the auth rate limiter would see every user as the proxy's IP.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// Comma-separated list of allowed browser origins; any origin if unset (dev).
const origins = process.env.CLIENT_ORIGIN?.split(",").map((o) => o.trim());
app.use(cors(origins ? { origin: origins } : undefined));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/transactions", requireAuth, transactionRoutes);
app.use("/api/analytics", requireAuth, analyticsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
