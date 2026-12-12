import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthPage from "./AuthPage";

const login = vi.fn();
const register = vi.fn();
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ login, register }) }));

beforeEach(() => vi.clearAllMocks());

describe("AuthPage", () => {
  it("submits email and password to login", async () => {
    login.mockResolvedValue();
    render(<AuthPage />);

    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(login).toHaveBeenCalledWith({ email: "ada@example.com", password: "password123" });
  });

  it("shows the server's error message when login fails", async () => {
    login.mockRejectedValue({ response: { data: { message: "Invalid email or password" } } });
    render(<AuthPage />);

    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
  });

  it("switches to registration, which also asks for a name", async () => {
    register.mockResolvedValue();
    render(<AuthPage />);
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /need an account/i }));
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({ name: "Ada", email: "ada@example.com", password: "password123" })
    );
  });
});
