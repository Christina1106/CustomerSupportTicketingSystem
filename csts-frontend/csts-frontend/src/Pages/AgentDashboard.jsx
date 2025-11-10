// src/Pages/AgentDashboard.jsx
import React, { useEffect, useState } from "react";
import { FaTicketAlt, FaCommentDots, FaUserCircle } from "react-icons/fa";
import * as ticketService from "../api/ticketService";
import * as commentService from "../api/commentService";
import "./AgentDashboard.css";
import { toast } from "react-toastify";

/* --- helpers to decode token claims in a tolerant way --- */
const decodeToken = (tok) => {
  if (!tok) return null;
  try {
    const base64Url = tok.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(base64));
  } catch (e) {
    return null;
  }
};

const getUserFromToken = (tok) => {
  const p = decodeToken(tok) || {};
  const id =
    p.userId ??
    p.UserId ??
    p.sub ??
    p.nameid ??
    p["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ??
    null;
  const name = p.unique_name ?? p.name ?? p.fullName ?? p.FullName ?? p.email ?? "Agent";
  return { id: id ? Number(id) : null, name };
};

export default function AgentDashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [agentName, setAgentName] = useState("Agent");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [commentsList, setCommentsList] = useState([]);

  // read token and user info (sync)
  // read token and user info (sync)
const token = localStorage.getItem("token");
const user = getUserFromToken(token);

// prefer an explicit stored name (set on login), then fall back to token claims
const storedName = localStorage.getItem("name"); // read from login response if available
const displayName = storedName || (user && user.name) || "Agent";

useEffect(() => {
  setAgentName(displayName);
}, [token, storedName]);

  // tolerant resolved check (handles "Resolved", 4, "4", etc)
  const isTicketResolved = (t) => {
    if (!t) return false;
    const s = (t.status ?? "").toString().toLowerCase();
    return s === "resolved" || s === "4" || s.includes("resolved");
  };

  // load tickets (we call /tickets and filter locally by assignedTo if needed)
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await ticketService.getAllTickets();
        let myTickets = Array.isArray(data) ? data : [];
        if (user?.id) {
          myTickets = myTickets.filter((t) => {
            const assignedId = t.assignedToId ?? t.assignedTo ?? t.assigned;
            if (assignedId && Number(assignedId) === Number(user.id)) return true;
            const assignedName = (t.assignedToName ?? t.assignedName ?? t.assignedFullName ?? t.assigned?.fullName ?? "").toString();
            return assignedName && assignedName.toLowerCase() === String(user.name).toLowerCase();
          });
        }
        setTickets(myTickets);
      } catch (err) {
        console.error("Failed to load tickets:", err);
        toast.error("Failed to load tickets");
        setTickets([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.id, refreshKey]);

  // Resolve handler: call API, on success update local state so UI flips instantly
  const handleResolve = async (ticket) => {
    const id = ticket.ticketId ?? ticket.id;
    if (!id) return alert("Ticket id missing");
    try {
      // call API
      await ticketService.resolveTicket(id);

      // optimistic update: mark the ticket resolved in local state so button/row updates immediately
      setTickets((prev) =>
        prev.map((t) => {
          const tid = t.ticketId ?? t.id;
          if (String(tid) === String(id)) {
            // preserve shape, but update status & updated date
            return {
              ...t,
              status: "Resolved",
              updatedDate: new Date().toISOString(),
            };
          }
          return t;
        })
      );

      toast.success(`Ticket #${id} marked resolved`);
      // optional: still bump refreshKey if you want to re-query server as well
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Resolve failed:", err);
      toast.error("Failed to resolve ticket");
    }
  };

  // open modal and fetch comments
  const openCommentModal = async (ticket) => {
    setSelectedTicket(ticket);
    setCommentText("");
    try {
      const ticketId = ticket.ticketId ?? ticket.id;
      const data = await commentService.getCommentsByTicket(ticketId);
      setCommentsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load comments for agent modal:", err);
      toast.error("Failed to load comments");
      setCommentsList([]);
    }
  };

  // close modal helper
  const closeCommentModal = () => {
    setSelectedTicket(null);
    setCommentText("");
    setCommentsList([]);
  };

  // submit a comment and refresh list
  const submitComment = async () => {
    if (!selectedTicket) return;
    if (!commentText.trim()) return toast.warn("Please enter a comment");
    const ticketId = selectedTicket.ticketId ?? selectedTicket.id;
    try {
      const payloadUserId = user?.id ?? undefined;
      await commentService.createComment({
        ticketId: Number(ticketId),
        userId: payloadUserId,
        message: commentText.trim(),
      });
      toast.success("Comment added");
      // refresh comments
      try {
        const data = await commentService.getCommentsByTicket(ticketId);
        setCommentsList(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to refresh comments after submit:", err);
      }
      setCommentText("");
    } catch (err) {
      console.error("Failed to add comment:", err);
      const serverMsg = err?.response?.data ?? err?.message;
      toast.error(typeof serverMsg === "string" ? serverMsg : "Failed to add comment");
    }
  };

  const totalTickets = tickets.length;
  const closedTickets = tickets.filter((t) => (t.status ?? "").toString().toLowerCase() === "closed" || t.status === 5).length;
  const activeTickets = totalTickets - closedTickets;

  return (
    <div className="agent-dashboard-page">
      <aside className="agent-sidebar">
        <h2>CSTS Agent</h2>
        <nav>
          <div className="nav-item active">🏠 Dashboard</div>
        </nav>
      </aside>

      <main className="agent-main">
        <header className="agent-header">
          <div>
            <h1>Welcome, {agentName}</h1>
            <p className="muted">Manage and resolve your assigned tickets</p>
          </div>
          <div className="agent-stats">
            <div className="stat">
              <div className="stat-title">Total</div>
              <div className="stat-value">{totalTickets}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Active</div>
              <div className="stat-value">{activeTickets}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Closed</div>
              <div className="stat-value">{closedTickets}</div>
            </div>
          </div>
        </header>

        <section className="tickets-section">
          <h2><FaTicketAlt className="icon" /> My Assigned Tickets</h2>

          {loading ? (
            <div className="loading">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="empty">No tickets assigned yet.</div>
          ) : (
            <div className="tickets-table-wrap">
              <table className="tickets-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => {
                    const id = t.ticketId ?? t.id;
                    const created = t.createdDate ?? t.createdAt ?? t.created ?? t.CreatedDate;
                    const resolved = isTicketResolved(t);

                    return (
                      <tr key={id}>
                        <td>{id}</td>
                        <td>{t.title}</td>
                        <td>{t.createdByName ?? t.createdBy?.fullName ?? t.customerName ?? "Customer"}</td>
                        <td>
                          {/* show friendly status */}
                          {resolved ? (
                            <span style={{ display: "inline-block", padding: "6px 10px", borderRadius: 12, background: "#d1fae5", color: "#065f46", fontWeight: 600 }}>
                              Resolved
                            </span>
                          ) : (
                            <span style={{ display: "inline-block", padding: "6px 10px", borderRadius: 12, background: "#f1f5f9", color: "#0f172a", fontWeight: 600 }}>
                              {typeof t.status === "string" ? t.status : (t.status ?? "New")}
                            </span>
                          )}
                        </td>
                        <td>{created ? new Date(created).toLocaleString() : "-"}</td>
                        <td style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          {/* Resolve button: red when actionable; green label when resolved */}
                          {!resolved ? (
                            <button
                              type="button"
                              onClick={() => handleResolve(t)}
                              style={{
                                background: "#dc2626", // red
                                color: "#fff",
                                border: "none",
                                padding: "8px 12px",
                                borderRadius: 8,
                                cursor: "pointer",
                                fontWeight: 600
                              }}
                              title="Resolve ticket"
                            >
                              Resolve
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              style={{
                                background: "#10b981", // green
                                color: "#fff",
                                border: "none",
                                padding: "8px 12px",
                                borderRadius: 8,
                                fontWeight: 600,
                                cursor: "default",
                                opacity: 0.95
                              }}
                            >
                              Resolved
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn btn-comment"
                            onClick={() => openCommentModal(t)}
                            style={{
                              background: "#2563eb",
                              color: "#fff",
                              border: "none",
                              padding: "8px 12px",
                              borderRadius: 8,
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                              cursor: "pointer",
                              fontWeight: 600
                            }}
                          >
                            <FaCommentDots /> Comment
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Comment Modal */}
      {selectedTicket && (
        <div
          className="modal-backdrop"
          onClick={(e) => e.target === e.currentTarget && closeCommentModal()}
        >
          <div className="comment-modal" onClick={(e) => e.stopPropagation()}>
            <h4>
              <FaUserCircle /> Comments — Ticket #{selectedTicket.ticketId ?? selectedTicket.id}
            </h4>

            {/* Existing comments (visible to agent) */}
            {(!commentsList || commentsList.length === 0) ? (
              <p className="muted">No comments yet</p>
            ) : (
              <ul className="agent-comments" style={{ maxHeight: 220, overflow: "auto", marginBottom: 12 }}>
                {commentsList.map((c) => (
                  <li key={c.commentId ?? c.id} style={{ padding: 8, borderBottom: "1px solid #eef2f7" }}>
                    <strong style={{ marginRight: 8 }}>
                      {c.userFullName ?? c.userName ?? c.user?.fullName ?? "User"}:
                    </strong>
                    <span>{c.message ?? c.Message}</span>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
                      {c.createdAt ? new Date(c.createdAt).toLocaleString() : (c.createdOn ?? "")}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* textarea to add a new comment */}
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write your comment..."
              style={{ width: "100%", minHeight: 90, padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
            />

            <div className="modal-actions" style={{ marginTop: 12 }}>
              <button type="button" className="cd-btn primary" onClick={submitComment}>
                Submit
              </button>
              <button type="button" className="cd-btn outline" onClick={closeCommentModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
