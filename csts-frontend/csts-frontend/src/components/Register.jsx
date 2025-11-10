import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "../api/userService";
import "./Register.css";

const Register = () => {
  const navigate = useNavigate();
  // changed "name" => "fullName"
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "Customer" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setMessage("");
  try {
    const payload = {
      FullName: form.fullName,
      Email: form.email,
      Password: form.password,
      Role: form.role || "Customer",
    };
    await register(payload); // userService.register now returns .data
    setMessage("✅ Registered successfully!");
    setTimeout(() => navigate("/login"), 1200);
  } catch (err) {
    console.error(err);
    setMessage("❌ Registration failed. Try again.");
  } finally {
    setLoading(false);
  }
};


  return (
    <div className="auth-page register-bg">
      <div className="auth-card">
        <h2>Register</h2>
        <form onSubmit={handleSubmit}>
          {/* changed name attribute to fullName and value to form.fullName */}
          <input name="fullName" placeholder="Full Name" value={form.fullName} onChange={handleChange} required />
          <input name="email" placeholder="Email" value={form.email} onChange={handleChange} required />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
          <button type="submit" disabled={loading}>{loading ? "Registering..." : "Register"}</button>
        </form>

        {message && <p className="msg">{message}</p>}
      </div>
    </div>
  );
};

export default Register;
