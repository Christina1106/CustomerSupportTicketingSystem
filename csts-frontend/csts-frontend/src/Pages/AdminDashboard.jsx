// src/Pages/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import "./AdminDashboard.css";
import * as userService from "../api/userService";
import * as ticketService from "../api/ticketService";

const normalizeUser = (u) => ({
  userId: u.userId ?? u.UserId ?? u.id ?? null,
  fullName: u.fullName ?? u.FullName ?? u.name ?? "",
  email: u.email ?? u.Email ?? "",
  role: u.role ?? u.Role ?? "",
  isActive: u.isActive ?? u.IsActive ?? false,
});

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [adminName, setAdminName] = useState("Admin");
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [newAgent, setNewAgent] = useState({ fullName: "", email: "", password: "" });
  const [newAdmin, setNewAdmin] = useState({ fullName: "", email: "", password: "" });
  const [assignInfo, setAssignInfo] = useState({ ticketId: "", agentId: "" });

  const getAdminNameFromToken = () => {
    const token = localStorage.getItem("token");
    if (!token) return "Admin";
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const decoded = JSON.parse(window.atob(base64));
      return decoded.unique_name || decoded.name || decoded.email || "Admin";
    } catch {
      return "Admin";
    }
  };
   const fetchData = async () => {
  setLoading(true);
  try {
    // fetch all users and tickets
    const [uRes, tRes] = await Promise.all([userService.getAllUsers(), ticketService.getAllTickets()]);

    // normalize users
    const rawUsers = uRes?.data ?? uRes ?? [];
    const normalized = (Array.isArray(rawUsers) ? rawUsers : []).map(normalizeUser);
    setUsers(normalized);
    setAgents(normalized.filter(u => (String(u.role || "").toLowerCase() === "agent")));
    setAdmins(normalized.filter(u => (String(u.role || "").toLowerCase() === "admin")));

    // normalize tickets into canonical shape (ticketId, assignedName, assignedToId)
    const rawTickets = tRes?.data ?? tRes ?? [];
    console.debug("fetched rawTickets (GET /api/tickets):", rawTickets); // debug

    const arr = Array.isArray(rawTickets) ? rawTickets : [];
    const normalizedTickets = arr.map(t => {
      // try many possible shapes returned by backend
      const assignedName =
        t.assignedToName ??
        t.assignedName ??
        t.assignedFullName ??
        (t.assigned && (typeof t.assigned === "string" ? t.assigned : (t.assigned.fullName ?? t.assigned.name))) ??
        t.assignedTo ??
        null;

      const assignedToId = t.assignedToId ?? t.assignedId ?? t.assigned?.id ?? t.assigned?.userId ?? null;

      return {
        ...t,
        ticketId: t.ticketId ?? t.id ?? t.ticketId,
        assignedName,
        assignedToId,
      };
    });

    setTickets(normalizedTickets);
    setAdminName(getAdminNameFromToken());
  } catch (err) {
    console.error("Error fetching data:", err?.response?.status, err?.response?.data || err.message);
  } finally {
    setLoading(false);
  }
};

  useEffect(() => { fetchData(); }, []);

  const handleAddAgent = async () => {
    if (!newAgent.fullName || !newAgent.email || !newAgent.password) return alert("All fields required!");
    try {
      await userService.addAgent({
        FullName: newAgent.fullName,
        Email: newAgent.email,
        Password: newAgent.password,
      });
      alert("✅ Agent added successfully!");
      setNewAgent({ fullName: "", email: "", password: "" });
      await fetchData();
    } catch (err) {
      console.error("addAgent error:", err.response?.data || err.message);
      alert("❌ Failed to add agent");
    }
  };

  const handleAddAdmin = async () => {
    if (!newAdmin.fullName || !newAdmin.email || !newAdmin.password) return alert("All fields required!");
    try {
      await userService.addAdmin({
        FullName: newAdmin.fullName,
        Email: newAdmin.email,
        Password: newAdmin.password,
      });
      alert("✅ Admin added successfully!");
      setNewAdmin({ fullName: "", email: "", password: "" });
      await fetchData();
    } catch (err) {
      console.error("addAdmin error:", err.response?.data || err.message);
      alert("❌ Failed to add admin");
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      await userService.updateUser(user.userId, { IsActive: !user.isActive });
      alert(`✅ User ${!user.isActive ? "activated" : "deactivated"} successfully`);
      await fetchData();
    } catch (err) {
      console.error("toggle status error:", err.response?.data || err.message);
      alert("❌ Operation failed");
    }
  };

  const removeUser = async (id) => {
    if (!window.confirm("Remove this user?")) return;
    try {
      await userService.deleteUser(id);
      alert("🗑 User removed successfully");
      await fetchData();
    } catch (err) {
      console.error("remove user error:", err.response?.data || err.message);
      alert("❌ Failed to remove user");
    }
  };

  const handleAssign = async () => {
  if (!assignInfo.ticketId || !assignInfo.agentId) return alert("Please select both Ticket ID and Agent.");

  const ticketId = assignInfo.ticketId;
  const agentId = assignInfo.agentId;

  try {
    const result = await ticketService.assignTicket(ticketId, agentId);
    console.debug("assignTicket result (PUT /api/tickets/...):", result); // debug

    // find agent display name from loaded agents (fallback to agentId)
    const selectedAgent = agents.find(a => String(a.userId ?? a.id) === String(agentId));
    const agentDisplay = selectedAgent?.fullName ?? selectedAgent?.FullName ?? selectedAgent?.email ?? `Agent ${agentId}`;

    // update local tickets state immediately so UI shows assigned agent
    setTickets(prev => prev.map(t => {
      const id = t.ticketId ?? t.id ?? t.ticketId;
      if (String(id) === String(ticketId)) {
        return {
          ...t,
          // set fields your UI checks so the row shows correctly
          assignedTo: agentDisplay,
          assignedName: agentDisplay,
          assignedFullName: agentDisplay,
          assignedToId: Number(agentId)
        };
      }
      return t;
    }));

    // fallback: refresh from server so state remains authoritative
    await fetchData();

    alert("✅ Ticket assigned successfully!");
    setAssignInfo({ ticketId: "", agentId: "" });
  } catch (err) {
    console.error("assign error:", err?.response ?? err, err?.attempts ?? "");
    const status = err?.response?.status;
    const server = err?.response?.data ?? err?.message ?? JSON.stringify(err?.attempts ?? {});
    alert(`❌ Assignment failed${status ? ` (HTTP ${status})` : ""}\n${typeof server === "object" ? JSON.stringify(server) : server}`);
  }
};


  const getStatusLabel = (status) => {
    if (typeof status === "string") return status;
    switch (status) {
      case 1: return "Open";
      case 2: return "Assigned";
      case 3: return "Resolved";
      case 4: return "Closed";
      default: return "Unknown";
    }
  };

  const ticketChartData = [
    { name: "Open", value: tickets.filter((t) => (t.status === 1 || String(t.status).toLowerCase() === "open")).length },
    { name: "Assigned", value: tickets.filter((t) => (t.status === 2 || String(t.status).toLowerCase() === "assigned")).length },
    { name: "Resolved", value: tickets.filter((t) => (t.status === 3 || String(t.status).toLowerCase() === "resolved")).length },
    { name: "Closed", value: tickets.filter((t) => (t.status === 4 || String(t.status).toLowerCase() === "closed")).length },
  ];

  const COLORS = ["#4e79a7", "#f28e2b", "#76b7b2", "#e15759"];

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <h2>CSTS Helpdesk</h2>
        <ul>
          <li className={activeSection === "dashboard" ? "active" : ""} onClick={() => setActiveSection("dashboard")}>🏠 Dashboard</li>
          <li className={activeSection === "users" ? "active" : ""} onClick={() => setActiveSection("users")}>👥 Users</li>
          <li className={activeSection === "tickets" ? "active" : ""} onClick={() => setActiveSection("tickets")}>🎫 Tickets</li>
        </ul>
      </aside>

      <main className="main-content">
        <header className="header">
          <h1>Welcome, {adminName}</h1>
          <p>Manage your support operations efficiently</p>
        </header>

        {activeSection === "dashboard" && (
          <>
            <div className="stats-grid">
              <div className="card blue">Total Users: {users.length}</div>
              <div className="card green">Agents: {agents.length}</div>
              <div className="card orange">Admins: {admins.length}</div>
              <div className="card purple">Tickets: {tickets.length}</div>
            </div>

            <section className="chart-section">
              <h2>📊 Ticket Status Overview</h2>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={ticketChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                      {ticketChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}

        {activeSection === "users" && (
          <>
            <section className="add-user-section">
              <h2>➕ Add Agent / Admin</h2>

              <div className="form-row">
                <h3>Add Agent</h3>
                <input type="text" placeholder="Full Name" value={newAgent.fullName}
                  onChange={(e) => setNewAgent({ ...newAgent, fullName: e.target.value })} />
                <input type="email" placeholder="Email" value={newAgent.email}
                  onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })} />
                <input type="password" placeholder="Password" value={newAgent.password}
                  onChange={(e) => setNewAgent({ ...newAgent, password: e.target.value })} />
                <button onClick={handleAddAgent}>Add Agent</button>
              </div>

              <div className="form-row">
                <h3>Add Admin</h3>
                <input type="text" placeholder="Full Name" value={newAdmin.fullName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })} />
                <input type="email" placeholder="Email" value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} />
                <input type="password" placeholder="Password" value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} />
                <button onClick={handleAddAdmin}>Add Admin</button>
              </div>
            </section>

            <section className="admin-section">
              <h2>👥 User Management</h2>
              <table>
                <thead>
                  <tr>
                    <th>User ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.userId}>
                      <td>{u.userId}</td>
                      <td>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>{u.isActive ? "Active" : "Inactive"}</td>
                      <td>
                        <button onClick={() => toggleUserStatus(u)}>{u.isActive ? "Deactivate" : "Activate"}</button>
                        <button onClick={() => removeUser(u.userId)}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}

        {activeSection === "tickets" && (
          <>
            <section className="ticket-section">
              <h2>🎫 Ticket Management</h2>
              <table>
                <thead>
                  <tr><th>Ticket ID</th><th>Title</th><th>Status</th><th>Assigned To</th></tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.ticketId ?? t.id}>
                      <td>{t.ticketId ?? t.id}</td>
                      <td>{t.title}</td>
                      <td>{getStatusLabel(t.status)}</td>
                      <td>{t.assignedTo ?? t.assignedName ?? t.assignedFullName ?? "Unassigned"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="assign-section">
              <h2>🧾 Assign Ticket</h2>
              <input type="number" placeholder="Ticket ID" value={assignInfo.ticketId}
                onChange={(e) => setAssignInfo({ ...assignInfo, ticketId: e.target.value })} />
              <select value={assignInfo.agentId} onChange={(e) => setAssignInfo({ ...assignInfo, agentId: e.target.value })}>
                <option value="">Select Agent</option>
                {agents.map((a) => <option key={a.userId} value={a.userId}>{a.fullName}</option>)}
              </select>
              <button onClick={handleAssign}>Assign</button>
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
