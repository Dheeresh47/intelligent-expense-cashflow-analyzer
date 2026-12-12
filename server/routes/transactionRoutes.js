import express from "express";
import { createExpense, getExpenses, deleteTransaction } from "../controllers/transactionController.js";
import {
  validate,
  createTransactionSchema,
  listQuerySchema,
  idParamSchema,
} from "../middleware/validate.js";

const router = express.Router();

router.post("/", validate(createTransactionSchema), createExpense);
router.get("/", validate(listQuerySchema, "query"), getExpenses);
router.delete("/:id", validate(idParamSchema, "params"), deleteTransaction);

export default router;
