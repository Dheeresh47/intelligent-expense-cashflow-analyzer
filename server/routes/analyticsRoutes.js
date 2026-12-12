import express from "express";
import { getDashboardData } from "../controllers/analyticsController.js";
import { validate, overviewQuerySchema } from "../middleware/validate.js";

const router = express.Router();

router.get("/overview", validate(overviewQuerySchema, "query"), getDashboardData);

export default router;
