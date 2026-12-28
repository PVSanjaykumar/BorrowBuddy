import { useState, useEffect, useCallback } from "react";
import API from "../services/api";
import { AuthContext } from "./AuthContext.js";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(() =>
    Boolean(sessionStorage.getItem("token")),
  );

  // Restore existing session
  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      return;
    }

    let ignore = false;

    const restoreSession = async () => {
      try {
        const res = await API.get("/auth/me");

        if (!ignore) {
          setUser(res.data.user);
        }
      } catch  {
        if (!ignore) {
          sessionStorage.removeItem("token");
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      ignore = true;
    };
  }, []);

  // Login
  const login = async (email, password) => {
    const res = await API.post("/auth/login", {
      email: email.trim().toLowerCase(),
      password,
    });

    sessionStorage.setItem("token", res.data.token);
    setUser(res.data.user);

    return res.data;
  };

  // Register
  const register = async (userData) => {
    const res = await API.post("/auth/register", {
      ...userData,
      email: userData.email.trim().toLowerCase(),
    });

    return res.data;
  };

  // Refresh logged-in user details
  const refreshUser = useCallback(async () => {
    const res = await API.get("/auth/me");
    setUser(res.data.user);
    return res.data.user;
  }, []);

  // Logout
  const logout = () => {
    sessionStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
