import { useState } from "react";
import { Form, Button, Card, Alert } from "react-bootstrap";
import { createExpense, updateTransaction } from "../services/transactionService.js";
import { errorMessage } from "../services/api";
import { today } from "../utils/format";

const EMPTY = { amount: "", category: "", description: "", date: "", type: "expense" };

const fromTransaction = (t) => ({
  type: t.type,
  amount: String(t.amount),
  category: t.category,
  description: t.description ?? "",
  date: String(t.date).slice(0, 10),
});

/**
 * Add a transaction, or edit one when `initial` is given.
 * `categories` feeds the category suggestions; `card={false}` drops the card
 * wrapper (used inside the edit modal).
 */
const TransactionForm = ({ onSaved, initial, categories = [], card = true }) => {
  const editing = Boolean(initial);
  const [formData, setFormData] = useState(editing ? fromTransaction(initial) : EMPTY);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = { ...formData, amount: Number(formData.amount) };
    try {
      if (editing) await updateTransaction(initial._id, payload);
      else await createExpense(payload);
      if (!editing) setFormData(EMPTY);
      onSaved();
    } catch (err) {
      setError(errorMessage(err, editing ? "Failed to save changes." : "Failed to add transaction."));
    } finally {
      setSubmitting(false);
    }
  };

  const form = (
    <>
      {error && <Alert variant="danger">{error}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Form.Group controlId="txn-type" className="mb-2">
          <Form.Label>Type</Form.Label>
          <Form.Select name="type" value={formData.type} onChange={handleChange}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Form.Select>
        </Form.Group>

        <Form.Group controlId="txn-amount" className="mb-2">
          <Form.Label>Amount (₹)</Form.Label>
          <Form.Control
            type="number"
            name="amount"
            min="0.01"
            step="any"
            value={formData.amount}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Form.Group controlId="txn-category" className="mb-2">
          <Form.Label>Category</Form.Label>
          <Form.Control
            type="text"
            name="category"
            maxLength={50}
            list="txn-category-options"
            placeholder="e.g. Food, Rent, Salary"
            value={formData.category}
            onChange={handleChange}
            required
          />
          <datalist id="txn-category-options">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Form.Group>

        <Form.Group controlId="txn-description" className="mb-2">
          <Form.Label>Description</Form.Label>
          <Form.Control
            type="text"
            name="description"
            maxLength={200}
            value={formData.description}
            onChange={handleChange}
          />
        </Form.Group>

        <Form.Group controlId="txn-date" className="mb-3">
          <Form.Label>Date</Form.Label>
          <Form.Control
            type="date"
            name="date"
            max={today()}
            value={formData.date}
            onChange={handleChange}
            required
          />
        </Form.Group>

        <Button type="submit" variant="primary" className="w-100" disabled={submitting}>
          {submitting ? "Saving…" : editing ? "Save changes" : "Add transaction"}
        </Button>
      </Form>
    </>
  );

  if (!card) return form;

  return (
    <Card>
      <Card.Body>
        <Card.Title as="h5" className="mb-3">Add transaction</Card.Title>
        {form}
      </Card.Body>
    </Card>
  );
};

export default TransactionForm;
