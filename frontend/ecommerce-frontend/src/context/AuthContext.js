import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import { jwtDecode } from "jwt-decode";
import * as cognito from "../services/cognito";
import { setAuthToken } from "../services/api";

const AuthContext = createContext(null);

const USER_KEY = "cloudretail_user";

/*
  Mental model:

  Cognito → returns JWT
  JWT → contains groups
  We decode → set isAdmin
  UI reacts automatically
*/

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // -------------------------
  // Helper: decode token safely
  // -------------------------
  const processToken = useCallback((idToken) => {
    if (!idToken) return;

    const decoded = jwtDecode(idToken);

    const groups = decoded["cognito:groups"] || [];

    const admin = groups.some(
      (g) => String(g).toLowerCase() === "admin"
    );

    const userData = {
      email: decoded.email,
      username: decoded.email,
    };

    setToken(idToken);
    setUser(userData);
    setIsAdmin(admin);
    setAuthToken(idToken);

    localStorage.setItem(USER_KEY, JSON.stringify(userData));
  }, []);

  // -------------------------
  // Load session on refresh
  // -------------------------
  const loadSession = useCallback(async () => {
    try {
      const session = await cognito.getSession();

      if (session?.idToken) {
        processToken(session.idToken);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [processToken]);

  // -------------------------
  // Clear everything
  // -------------------------
  const clearSession = () => {
    setToken(null);
    setUser(null);
    setIsAdmin(false);
    setAuthToken(null);
    localStorage.removeItem(USER_KEY);
  };

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // -------------------------
  // Login
  // -------------------------
  const login = useCallback(
    async (email, password) => {
      const { idToken } = await cognito.login(email, password);

      processToken(idToken);
    },
    [processToken]
  );

  // -------------------------
  // Register
  // -------------------------
  const registerUser = useCallback(async (email, password) => {
    await cognito.register(email, password);
  }, []);

  // -------------------------
  // Logout
  // -------------------------
  const logout = useCallback(() => {
    cognito.logout();
    clearSession();
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    isAdmin,
    login,
    register: registerUser,
    logout,
    loadSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
