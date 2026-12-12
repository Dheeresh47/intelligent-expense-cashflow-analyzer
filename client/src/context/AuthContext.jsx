import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { TOKEN_KEY } from "../services/api";
import { registerUser, loginUser, getMe } from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Restore the session from a stored token.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    getMe()
      .then((res) => setUser(res.data.data.user))
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  // Raised by the axios interceptor when the token is rejected.
  useEffect(() => {
    window.addEventListener("auth:logout", logout);
    return () => window.removeEventListener("auth:logout", logout);
  }, [logout]);

  const authenticate = async (request, payload) => {
    const res = await request(payload);
    localStorage.setItem(TOKEN_KEY, res.data.data.token);
    setUser(res.data.data.user);
  };

  const value = {
    user,
    loading,
    login: (payload) => authenticate(loginUser, payload),
    register: (payload) => authenticate(registerUser, payload),
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
