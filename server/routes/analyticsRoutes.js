import express from "express";
import { getDashboardData, getMoneyFlow, getCategoryTrend, getForecast } from "../controllers/analyticsController.js";
import { validate, overviewQuerySchema, categoryTrendQuerySchema, forecastQuerySchema } from "../middleware/validate.js";

const router = express.Router();

router.get("/overview", validate(overviewQuerySchema, "query"), getDashboardData);
router.get("/flow", validate(overviewQuerySchema, "query"), getMoneyFlow);
router.get("/forecast", validate(forecastQuerySchema, "query"), getForecast);
router.get("/category", validate(categoryTrendQuerySchema, "query"), getCategoryTrend);

export default router;
