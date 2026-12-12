import { useState } from "react";
import { Form, Button, Card } from "react-bootstrap";
import { createExpense } from "../services/transactionService.js";

const TransactionForm = ({ onExpenseAdded }) => {
  const [formData, setFormData] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
    type: "expense"
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await createExpense({
        ...formData,
        amount: Number(formData.amount)
      });

      setFormData({
        amount: "",
        category: "",
        description: "",
        date: "",
        type: "expense"
      });

      onExpenseAdded();
    } catch (error) {
      console.error("Failed to add transaction", error);
    }
  };

  return (
    <Card className="mb-4">
      <Card.Body>
        <Card.Title>Add Transaction</Card.Title>

        <Form onSubmit={handleSubmit}>
          {/* Type Selector */}
          <Form.Group controlId="txn-type" className="mb-2">
            <Form.Label>Type</Form.Label>
            <Form.Select
              name="type"
              value={formData.type}
              onChange={handleChange}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </Form.Select>
          </Form.Group>

          {/* Amount */}
          <Form.Group controlId="txn-amount" className="mb-2">
            <Form.Label>Amount</Form.Label>
            <Form.Control
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              required
            />
          </Form.Group>

          {/* Category */}
          <Form.Group controlId="txn-category" className="mb-2">
            <Form.Label>Category</Form.Label>
            <Form.Control
              type="text"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            />
          </Form.Group>

          {/* Description */}
          <Form.Group controlId="txn-description" className="mb-2">
            <Form.Label>Description</Form.Label>
            <Form.Control
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
            />
          </Form.Group>

          {/* Date */}
          <Form.Group controlId="txn-date" className="mb-3">
            <Form.Label>Date</Form.Label>
            <Form.Control
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </Form.Group>

          <Button type="submit" variant="primary">
            Add Transaction
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default TransactionForm;