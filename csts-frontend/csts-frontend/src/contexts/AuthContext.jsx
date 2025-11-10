// src/contexts/AuthContext.jsx
import React, { createContext, useState, useEffect } from "react";
import { getRoleFromToken, getNameFromToken, getUserIdFromToken } from "../utils/token";

export const AuthContext = createContext();

const initialUser = (() => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  return {
    token,
    role: localStorage.getItem("role") || getRoleFromToken(token),
    name: localStorage.getItem("name") || getNameFromToken(token),
    userId: localStorage.getItem("userId") || String(getUserIdFromToken(token) ?? "")
  };
})();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(initialUser);

  useEffect(() => {
    const onStorage = (e) => {
      if (!["token", "role", "name", "userId"].includes(e.key)) return;
      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        return;
      }
      setUser({
        token,
        role: localStorage.getItem("role") || getRoleFromToken(token),
        name: localStorage.getItem("name") || getNameFromToken(token),
        userId: localStorage.getItem("userId") || String(getUserIdFromToken(token) ?? "")
      });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    localStorage.removeItem("userId");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, logout }}>{children}</AuthContext.Provider>;
};
