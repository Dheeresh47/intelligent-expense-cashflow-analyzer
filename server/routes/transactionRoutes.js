import express from "express";
import { createExpense, getExpenses, deleteTransaction } from "../controllers/transactionController.js";

const router = express.Router();

router.post("/", createExpense);
router.get("/", getExpenses);
router.delete("/:id", deleteTransaction);

export default router;