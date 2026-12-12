import { z } from "zod";
import { HttpError } from "./errorHandler.js";

const MAX_AMOUNT = 1e9;

export const createTransactionSchema = z
  .object({
    type: z.enum(["expense", "income"]),
    amount: z.coerce
      .number({ error: "amount must be a number" })
      .positive("amount must be greater than 0")
      .max(MAX_AMOUNT, "amount is too large")
      .transform((n) => Math.round(n * 100) / 100),
    category: z.string().trim().min(1, "category is required").max(50),
    description: z.string().trim().max(200).optional(),
    date: z.coerce
      .date({ error: "date must be a valid date" })
      .refine((d) => d.getFullYear() >= 2000, "date is too far in the past")
      .refine((d) => d.getTime() <= Date.now() + 864e5, "date cannot be in the future"),
  })
  // Unknown keys (e.g. a client-supplied userId) are dropped, not trusted.
  .strip();

export const registerSchema = z.object({
  name: z.string().trim().min(1, "name is required").max(50),
  email: z.string().trim().toLowerCase().pipe(z.email("email is not valid")),
  // bcrypt only uses the first 72 bytes, so longer passwords are rejected.
  password: z.string().min(8, "password must be at least 8 characters").max(72),
}).strip();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("email is not valid")),
  password: z.string().min(1, "password is required").max(72),
}).strip();

export const listQuerySchema = z.object({
  type: z.enum(["expense", "income"]).optional(),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "id must be a valid ObjectId"),
});

export const overviewQuerySchema = z.object({
  range: z.enum(["all", "1", "3", "6", "12"]).optional(),
});

/** Validate req[source] with `schema`; store the parsed value on req.valid[source]. */
export const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    return next(new HttpError(400, "Validation failed", errors));
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};
