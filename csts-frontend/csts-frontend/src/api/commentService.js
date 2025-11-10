// src/api/commentService.js
import api from "./api";

// ============================================================
// GET: api/comments/ticket/{ticketId}
// ============================================================
export const getCommentsByTicket = async (ticketId) => {
  if (!ticketId) return [];
  try {
    const res = await api.get(`/comments/ticket/${ticketId}`);
    return res.data;
  } catch (err) {
    console.error("Failed to fetch comments:", err);
    throw err;
  }
};

// ============================================================
// POST: api/comments
// ============================================================
export const createComment = async (payload) => {
  try {
    // backend expects TicketId and Message only
    const body = {
      TicketId: payload.ticketId,
      Message: payload.message,
    };

    const res = await api.post(`/comments`, body);
    return res.data;
  } catch (err) {
    console.error("Failed to create comment:", err);
    throw err;
  }
};

// ============================================================
// DELETE: api/comments/{id} (optional)
// ============================================================
export const deleteComment = async (id) => {
  try {
    const res = await api.delete(`/comments/${id}`);
    return res.data;
  } catch (err) {
    console.error("Failed to delete comment:", err);
    throw err;
  }
};
