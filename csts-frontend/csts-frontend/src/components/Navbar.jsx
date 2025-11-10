// src/components/Navbar.jsx
import { getRoleFromToken } from "../utils/token";
import React, { useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import "./Navbar.css";
import { AuthContext } from "../contexts/AuthContext";

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // derive logged-in and role directly from context; no local state -> no flicker
  const isLoggedIn = !!user?.token;
  const storedRole = user?.role ?? (user?.token ? getRoleFromToken(user.token) : null);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const goToDashboard = () => {
    const role = String(storedRole || "customer").toLowerCase();
    if (role.includes("admin")) navigate("/admin");
    else if (role.includes("agent")) navigate("/agent");
    else navigate("/customer");
  };

  return (
    <nav className="main-navbar">
      <div className="nav-logo" onClick={() => navigate("/")}>CSTS</div>

      <div className="nav-links">
        <Link to="/">Home</Link>
        {!isLoggedIn ? (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        ) : (
          <>
            <button className="dash-btn" onClick={goToDashboard}>Dashboard</button>
            <button className="logout-btn" onClick={handleLogout}><LogOut size={18} /> Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
