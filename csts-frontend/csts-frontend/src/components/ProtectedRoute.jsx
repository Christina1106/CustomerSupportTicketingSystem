// src/components/ProtectedRoute.jsx
import React, { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import { getRoleFromToken } from "../utils/token";

const normalize = (v) => (v ? String(v).toLowerCase() : null);

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user } = useContext(AuthContext);

  // prefer context user, fall back to token decode if present
  const token = user?.token ?? localStorage.getItem("token");
  const storedRole = user?.role ?? (token ? getRoleFromToken(token) : null);
  const role = normalize(storedRole);

  // if there's no token at all, force login
  if (!token) return <Navigate to="/login" replace />;

  // if allowedRoles specified, ensure role matches
  if (allowedRoles.length) {
    const allowed = allowedRoles.map(r => String(r).toLowerCase());
    if (!allowed.includes(role)) {
      // route user to their dashboard instead of showing forbidden
      if (role?.includes("admin")) return <Navigate to="/admin" replace />;
      if (role?.includes("agent")) return <Navigate to="/agent" replace />;
      if (role?.includes("customer") || role?.includes("user")) return <Navigate to="/customer" replace />;
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
