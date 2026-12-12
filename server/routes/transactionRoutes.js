import express from "express";
import {
  createExpense,
  getExpenses,
  getCategories,
  updateTransaction,
  deleteTransaction,
} from "../controllers/transactionController.js";
import {
  validate,
  createTransactionSchema,
  listQuerySchema,
  idParamSchema,
} from "../middleware/validate.js";

const router = express.Router();

router.post("/", validate(createTransactionSchema), createExpense);
router.get("/", validate(listQuerySchema, "query"), getExpenses);
router.get("/categories", getCategories);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(createTransactionSchema),
  updateTransaction
);
router.delete("/:id", validate(idParamSchema, "params"), deleteTransaction);

export default router;
