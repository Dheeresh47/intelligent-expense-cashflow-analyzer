import { useState } from "react";
import { Form, Button, Card, Alert } from "react-bootstrap";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

const AuthPage = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isLogin) await login({ email: form.email, password: form.password });
      else await register(form);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 420, marginTop: "10vh" }}>
      <Card className="shadow-sm">
        <Card.Body>
          <Card.Title as="h4" className="mb-1">Expense &amp; Cashflow Analyzer</Card.Title>
          <p className="text-muted">{isLogin ? "Sign in to your account" : "Create an account"}</p>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            {!isLogin && (
              <Form.Group controlId="auth-name" className="mb-3">
                <Form.Label>Name</Form.Label>
                <Form.Control name="name" value={form.name} onChange={handleChange} required maxLength={50} />
              </Form.Group>
            )}
            <Form.Group controlId="auth-email" className="mb-3">
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" />
            </Form.Group>
            <Form.Group controlId="auth-password" className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? "current-password" : "new-password"}
              />
              {!isLogin && <Form.Text className="text-muted">At least 8 characters.</Form.Text>}
            </Form.Group>
            <Button type="submit" className="w-100" disabled={submitting}>
              {submitting ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
            </Button>
          </Form>

          <div className="text-center mt-3">
            <Button
              variant="link"
              onClick={() => { setMode(isLogin ? "register" : "login"); setError(null); }}
            >
              {isLogin ? "Need an account? Register" : "Have an account? Sign in"}
            </Button>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default AuthPage;
