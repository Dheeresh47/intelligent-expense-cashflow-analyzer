import express from "express";
import cors from "cors";
import transactionRoutes from "./routes/transactionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Comma-separated list of allowed browser origins; any origin if unset (dev).
const origins = process.env.CLIENT_ORIGIN?.split(",").map((o) => o.trim());
app.use(cors(origins ? { origin: origins } : undefined));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/transactions", transactionRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
