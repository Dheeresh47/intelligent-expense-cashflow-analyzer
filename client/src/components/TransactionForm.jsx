import { useState } from "react";
import { Form, Button, Card, Alert } from "react-bootstrap";
import { createExpense } from "../services/transactionService.js";
import { errorMessage } from "../services/api";
import { today } from "../utils/format";

const EMPTY = { amount: "", category: "", description: "", date: "", type: "expense" };

const TransactionForm = ({ onExpenseAdded }) => {
  const [formData, setFormData] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await createExpense({ ...formData, amount: Number(formData.amount) });
      setFormData(EMPTY);
      onExpenseAdded();
    } catch (err) {
      setError(errorMessage(err, "Failed to add transaction."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <Card.Body>
        <Card.Title as="h5" className="mb-3">Add transaction</Card.Title>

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
              placeholder="e.g. Food, Rent, Salary"
              value={formData.category}
              onChange={handleChange}
              required
            />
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
            {submitting ? "Adding…" : "Add transaction"}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default TransactionForm;
