// src/components/Login.jsx
import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthContext } from "../contexts/AuthContext";
import { login } from "../api/userService";
import { getRoleFromToken, getNameFromToken, getUserIdFromToken } from "../utils/token";
import "./Login.css";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const navigateByRole = (role) => {
    const r = (role || "").toString().toLowerCase();
    if (r.includes("admin")) navigate("/admin");
    else if (r.includes("agent")) navigate("/agent");
    else navigate("/customer");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
        const data = await login(form); 

      const token =
        (data && typeof data === "object" && (data.token ?? data.accessToken ?? data.access_token)) ||
        (typeof data === "string" ? data : null);

      if (!token) throw new Error("No token returned from server");

      // write token first
      localStorage.setItem("token", token);

      // explicit fields if any
      const explicitRole = data?.role ?? data?.Role ?? data?.roles ?? data?.Roles ?? null;
      const explicitName = data?.name ?? data?.fullName ?? data?.FullName ?? null;
      const explicitUserId = data?.userId ?? data?.UserId ?? null;

      // derive from token
      const derivedRole = getRoleFromToken(token);
      const derivedName = getNameFromToken(token);
      const derivedUserId = getUserIdFromToken(token);

      const finalRole = explicitRole || derivedRole || localStorage.getItem("role") || "Customer";
      const finalName = explicitName || derivedName || form.email;
      const finalUserId = explicitUserId ?? derivedUserId ?? null;

      localStorage.setItem("role", finalRole);
      if (finalName) localStorage.setItem("name", finalName);
      if (finalUserId != null) localStorage.setItem("userId", String(finalUserId));

      setUser({ token, role: finalRole, name: finalName, userId: finalUserId });

      toast.success("Login successful");
      navigateByRole(finalRole);
    } catch (err) {
      console.error("Login failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err.message ||
        "Login failed. Check credentials and try again.";
      toast.error(typeof msg === "string" ? msg : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Login</h2>
        <form onSubmit={handleSubmit}>
          <input name="email" placeholder="Email" value={form.email} onChange={handleChange} required autoComplete="username" />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required autoComplete="current-password" />
          <button type="submit" disabled={loading}>{loading ? "Signing in..." : "Login"}</button>
        </form>
        <p className="register-link">New user? <Link to="/register">Please register</Link></p>
      </div>
    </div>
  );
};

export default Login;
