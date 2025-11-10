// src/Pages/CustomerDashboard.jsx
import React, { useEffect, useState } from "react";
import {
  FaUser,
  FaTicketAlt,
  FaPlusCircle,
  FaCommentDots,
  FaPaperPlane,
  FaCheckCircle,
  FaClipboardCheck,
} from "react-icons/fa";
import * as ticketService from "../api/ticketService";
import * as commentService from "../api/commentService";
import "./CustomerDashboard.css";
import { toast } from "react-toastify";

/* Utility: decode JWT payload safely and return object or null */
/* Utility: decode JWT payload safely and return object or null */
const decodeJwtPayload = (token) => {
  if (!token) return null;
  try {
    // tolerate missing padding and URL-safe base64
    const base64Url = token.split(".")[1] || "";
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    // add padding if needed
    const pad = base64.length % 4;
    const padded = pad ? base64 + "=".repeat(4 - pad) : base64;
    const json = window.atob(padded);
    return JSON.parse(json);
  } catch (e) {
    console.warn("JWT decode failed", e);
    return null;
  }
};

/* Utility: tolerant extraction of user info from common claim names */
const getUserFromToken = (token) => {
  const p = decodeJwtPayload(token);
  if (!p) return { id: null, name: "Customer" };

  const idRaw =
    p.userId ??
    p.UserId ??
    p.sub ??
    p.nameid ??
    p["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ??
    null;

  // coerce numeric id safely (if not a valid number -> null)
  const id = idRaw == null ? null : (Number(idRaw) || null);

  const name =
    p.unique_name ??
    p.name ??
    p.fullName ??
    p.FullName ??
    p.given_name ??
    p["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ??
    p.email ??
    "Customer";

  // always return a string for name
  return { id, name: String(name ?? "Customer") };
};


export default function CustomerDashboard() {
  const [userName, setUserName] = useState("Customer");
  const [userId, setUserId] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [newTicket, setNewTicket] = useState({ title: "", description: "", priority: "Medium" });
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  /* --- On mount: read token and extract user info --- */
  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = getUserFromToken(token);
    setUserName(u.name ?? "Customer");
    setUserId(u.id ?? null);
  }, []);

  /* --- Load tickets (server filters by token) --- */
  useEffect(() => {
    // if no token/user id present we still try to fetch (server will Unauthorized),
    // but keep the old behavior of showing helpful debug UI when userId missing.
    if (userId === null) {
      setLoading(false);
      return;
    }

     const load = async () => {
  setLoading(true);
  try {
    const data = await ticketService.getAllTickets();
    const raw = Array.isArray(data) ? data : [];

    // normalize each ticket into a predictable shape used by the UI
    const normalized = raw.map(t => {
      return {
        ticketId: t.ticketId ?? t.TicketId ?? t.id ?? t.Id ?? null,
        title: t.title ?? t.Title ?? "",
        description: t.description ?? t.Description ?? "",
        // status stored as a string like "Resolved" / "Closed"
        status: (t.status ?? t.Status ?? "").toString(),
        // creator info
        createdById: t.createdById ?? t.CreatedById ?? t.CreatedBy?.userId ?? t.CreatedBy ?? null,
        createdByName: t.createdByName ?? t.CreatedByName ?? t.createdBy?.fullName ?? t.CreatedBy?.FullName ?? "",
        // assigned info
        assignedToId: t.assignedToId ?? t.AssignedToId ?? t.assignedTo ?? null,
        assignedName: t.assignedName ?? t.AssignedToName ?? t.assignedFullName ?? t.AssignedTo?.FullName ?? "Unassigned",
        createdDate: t.createdDate ?? t.CreatedDate ?? t.createdAt ?? t.CreatedAt ?? null,
        updatedDate: t.updatedDate ?? t.UpdatedDate ?? t.updatedAt ?? t.UpdatedAt ?? null,
        _raw: t
      };
    });

    console.debug("normalized tickets:", normalized);
    setTickets(normalized);
  } catch (err) {
    console.error("fetchTickets error:", err.response?.status, err.response?.data || err.message);
    toast.error("Failed to load tickets");
    setTickets([]);
  } finally {
    setLoading(false);
  }
};

    load();
  }, [userId, refreshKey]);

  /* --- Handle creating a new ticket --- */
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.title.trim() || !newTicket.description.trim()) {
      toast.warn("Please fill all fields");
      return;
    }

    // map numeric or string priority to expected enum-name string
    const priorityMap = { "1": "Low", "2": "Medium", "3": "High", "4": "Critical", 1: "Low", 2: "Medium", 3: "High", 4: "Critical" };
    const priorityValue = typeof newTicket.priority === "string"
      ? (priorityMap[newTicket.priority] || newTicket.priority || "Medium")
      : (priorityMap[newTicket.priority] || "Medium");

    const payload = {
      title: newTicket.title.trim(),
      description: newTicket.description.trim(),
      priority: priorityValue, // IMPORTANT: string like "Medium" or "High"
      // DO NOT send createdById - backend sets CreatedById from the token claims
    };

    try {
      const created = await ticketService.createTicket(payload);
      toast.success("Ticket created");
      setNewTicket({ title: "", description: "", priority: "Medium" });
      setRefreshKey((k) => k + 1); // refresh list
      // Optionally navigate or open the created ticket
    } catch (err) {
      console.error("createTicket error:", err.response?.status, err.response?.data || err.message);
      const serverMsg = err.response?.data || err.message;
      toast.error(`Failed to create ticket: ${typeof serverMsg === "object" ? JSON.stringify(serverMsg) : serverMsg}`);
    }
  };

  /* --- Load comments for a ticket and open modal --- */
  const fetchComments = async (ticketId) => {
    try {
      const data = await commentService.getCommentsByTicket(ticketId);
      setComments(Array.isArray(data) ? data : []);
      setSelectedTicket(ticketId);
    } catch (err) {
      console.error("fetchComments error:", err.response?.status, err.response?.data || err.message);
      toast.error("Failed to load comments");
    }
  };

  /* --- Add comment to a ticket --- */
  const handleAddComment = async (ticketId) => {
    if (!newComment.trim()) {
      toast.warn("Please write a comment");
      return;
    }

    const payload = {
      ticketId: Number(ticketId),
      message: newComment.trim(),
      // userId: Number(userId) // backend likely reads user from token; add only if required
    };

    try {
      await commentService.createComment(payload);
      toast.success("Comment added");
      setNewComment("");
      fetchComments(ticketId); // reload comments
    } catch (err) {
      console.error("addComment error:", err.response?.status, err.response?.data || err.message);
      toast.error("Failed to add comment");
    }
  };

  /* --- Close ticket (customer action) --- */
   
  
     const handleCloseTicket = async (ticketId) => {
  if (!window.confirm("Close this ticket?")) return;
  try {
    await ticketService.closeTicket(ticketId);
    toast.success("Ticket closed");
    setRefreshKey((k) => k + 1);
  } catch (err) {
    console.error("closeTicket error:", err);
    const serverMsg =
      err?.response?.data?.message ??
      err?.response?.data ??
      err?.response?.statusText ??
      err?.message ??
      "Unknown error";
    toast.error(`Failed to close ticket: ${typeof serverMsg === "object" ? JSON.stringify(serverMsg) : serverMsg}`);
  }
};

  /* --- small helpers --- */
  const getStatusLabel = (status) => {
    // Accept numbers or enum strings
    if (typeof status === "string") return status;
    switch (status) {
      case 1:
        return "New";
      case 2:
        return "Assigned";
      case 3:
        return "In Progress";
      case 4:
        return "Resolved";
      case 5:
        return "Closed";
      default:
        return "Unknown";
    }
  };

  // server returns status as a string: "Open","Assigned","InProgress","Resolved","Closed"
  const isClosed = (t) => {
  if (!t) return false;
  const s = (t.status ?? "").toString().toLowerCase();
  return s === "closed" || s === "5" || s.includes("closed");
};


  const totalTickets = tickets.length;
  const closedTickets = tickets.filter((t) => isClosed(t)).length;
  const activeTickets = totalTickets - closedTickets;

  /* ---------- DEBUG UI: show informative message when userId missing ---------- */
  if (!userId) {
    return (
      <div style={{ padding: 24 }}>
        <h3 style={{ color: "#203243" }}>No user id found</h3>
        <p style={{ color: "#4b5563" }}>
          The dashboard needs your user id to load tickets. This usually means either:
        </p>
        <ul style={{ color: "#4b5563" }}>
          <li>You are not logged in OR</li>
          <li>Your login didn't save user info into the token/localStorage OR</li>
          <li>The token's claim name is different from what the dashboard expects.</li>
        </ul>

        <h4 style={{ marginTop: 12 }}>Quick debug info (open Console)</h4>
        <pre style={{ background: "#f1f5f9", padding: 12, borderRadius: 8 }}>
token: {localStorage.getItem("token") ? "present" : "missing"}{"\n"}
localStorage.userId: {localStorage.getItem("userId") ?? "not set"}{"\n"}
localStorage.name: {localStorage.getItem("name") ?? "not set"}
        </pre>

        <p style={{ color: "#64748b" }}>
          If token is present, paste its decoded payload into the Console and tell me what claims you see.
        </p>
      </div>
    );
  }

  /* ---------- Normal UI ---------- */
  return (
    <div className="customer-dashboard">
      <header className="cd-header">
        <div>
          <h3><FaUser /> Welcome, {userName}</h3>
          <p className="cd-muted">Track & manage your support requests</p>
        </div>
        <div className="cd-stats">
          <div className="cd-card"><div className="cd-card-title">Total</div><div className="cd-card-value">{totalTickets}</div></div>
          <div className="cd-card"><div className="cd-card-title">Active</div><div className="cd-card-value">{activeTickets}</div></div>
          <div className="cd-card"><div className="cd-card-title">Closed</div><div className="cd-card-value">{closedTickets}</div></div>
        </div>
      </header>

      <section className="cd-section create-ticket">
        <div className="cd-panel">
          <h4><FaPlusCircle /> Create New Ticket</h4>
          <form onSubmit={handleCreateTicket}>
            <input placeholder="Title" value={newTicket.title} onChange={e => setNewTicket({...newTicket, title: e.target.value})} />
            <textarea placeholder="Description" value={newTicket.description} onChange={e => setNewTicket({...newTicket, description: e.target.value})} />
            <select value={newTicket.priority} onChange={e => setNewTicket({...newTicket, priority: e.target.value})}>
              <option value={"Low"}>Low</option>
              <option value={"Medium"}>Medium</option>
              <option value={"High"}>High</option>
              <option value={"Critical"}>Critical</option>
            </select>
            <button type="submit" className="cd-btn primary"><FaClipboardCheck /> Submit</button>
          </form>
        </div>
      </section>

      <section className="cd-section tickets-list">
        <div className="cd-panel">
          <h4><FaTicketAlt /> My Tickets</h4>
          <div className="cd-table-wrap">
            <table className="cd-table">
              <thead>
                <tr><th>ID</th><th>Title</th><th>Description</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr><td colSpan="5" className="cd-empty">No tickets found.</td></tr>
                ) : tickets.map(t => {
                  const id = t.ticketId ?? t.id;
                  // status might be enum name string from backend ("Open","Resolved", "Closed")
                  const statusLabel = typeof t.status === "string" ? t.status : getStatusLabel(t.status);
                  return (
                    <tr key={id}>
                      <td>{id}</td>
                      <td>{t.title}</td>
                      <td>{t.description}</td>
                      <td><span className={`cd-badge ${isClosed(t) ? 'closed' : (String(statusLabel).toLowerCase().includes('resolved') ? 'resolved' : 'open')}`}>{statusLabel}</span></td>
                       <td className="cd-actions">
  <button className="cd-btn outline" onClick={() => fetchComments(id)}>
    <FaCommentDots /> Comments
  </button>

  {/* Show Close button only when ticket is Resolved (and not already Closed) */}
  {(() => {
    const statusVal = t.status;
    const statusStr = (typeof statusVal === "string" ? statusVal : String(statusVal || "")).toLowerCase();
    const isResolved = statusStr.includes("resolved") || statusVal === 4;
    const alreadyClosed = isClosed(t); // re-uses your existing helper
    return (isResolved && !alreadyClosed) ? (
      <button
        className="cd-btn primary"
        style={{ marginLeft: 8 }}
        onClick={() => handleCloseTicket(id)}
        title="Close ticket"
      >
        <FaCheckCircle style={{ marginRight: 6 }} /> Close
      </button>
    ) : null;
  })()}
</td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Comments modal */}
      {selectedTicket && (
        <div className="cd-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setSelectedTicket(null)}>
          <div className="cd-modal" onClick={e => e.stopPropagation()}>
            <h4><FaCommentDots /> Comments — Ticket #{selectedTicket}</h4>

            {comments.length === 0 ? <p className="cd-muted">No comments yet</p> :
              <ul className="cd-comments">
                {comments.map(c => <li key={c.id ?? c.commentId}><strong>{c.userName ?? c.userFullName ?? c.user?.fullName ?? 'User'}:</strong> {c.message}</li>)}
              </ul>
            }

            <textarea value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Write a comment..." />
            <div className="cd-modal-actions">
              <button className="cd-btn primary" onClick={() => handleAddComment(selectedTicket)}><FaPaperPlane /> Send</button>
              <button className="cd-btn outline" onClick={() => setSelectedTicket(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
