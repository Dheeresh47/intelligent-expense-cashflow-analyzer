import { useState } from "react";
import { Form, Button, Card, Alert } from "react-bootstrap";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import { IconLogo, IconFlow, IconForecast, IconList } from "../components/Icons";

const POINTS = [
  { icon: IconList, title: "Search every transaction", text: "Filter by category, date and amount, then edit in place." },
  { icon: IconFlow, title: "See where money goes", text: "An interactive flow from income to expenses and savings." },
  { icon: IconForecast, title: "Look ahead, honestly", text: "A trend-based estimate that tells you when it can't be trusted." },
];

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
    <div className="auth-wrap">
      <section className="auth-hero" aria-label="About this app">
        <div className="brand">
          <span className="brand-mark">
            <IconLogo />
          </span>
          <div>
            <div className="brand-name">Cashflow</div>
            <div className="brand-sub">Expense analyzer</div>
          </div>
        </div>
        <h2>Understand your cashflow, not just your expenses.</h2>
        <ul className="auth-points">
          {POINTS.map(({ icon, title, text }) => {
            const Icon = icon;
            return (
            <li key={title}>
              <span className="kpi-icon" style={{ "--kpi-color": "var(--accent)" }}>
                <Icon width={16} height={16} />
              </span>
              <span>
                <strong>{title}</strong>
                {text}
              </span>
            </li>
            );
          })}
        </ul>
      </section>

      <div className="auth-form">
        <Card style={{ width: "100%", maxWidth: 400 }}>
          <Card.Body className="p-4">
            <Card.Title as="h1" className="h4 mb-1">
              {isLogin ? "Welcome back" : "Create your account"}
            </Card.Title>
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
                onClick={() => {
                  setMode(isLogin ? "register" : "login");
                  setError(null);
                }}
              >
                {isLogin ? "Need an account? Register" : "Have an account? Sign in"}
              </Button>
            </div>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;
