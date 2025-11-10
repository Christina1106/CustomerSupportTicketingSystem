// src/api/ticketService.js
import api from "./api";

// return parsed data (.data)
export const createTicket = (ticketData) => api.post("/tickets", ticketData).then(r => r.data);
export const getAllTickets = () => api.get("/tickets").then(r => r.data);
export const getTicketById = (id) => api.get(`/tickets/${id}`).then(r => r.data);
// backend GET /tickets already filters by token so getTicketsByUser just reuses getAll
export const getMyTickets = () => api.get("/tickets").then(r => r.data);

export const assignTicket = async (ticketId, agentId) => {
  // 1) try route param style first
  try {
    const r = await api.put(`/tickets/${ticketId}/assign/${agentId}`);
    return r.data;
  } catch (errRoute) {
    // if route fails, attempt body style (some APIs expect PUT /tickets/{id}/assign with { agentId })
    try {
      const r2 = await api.put(`/tickets/${ticketId}/assign`, { agentId });
      return r2.data;
    } catch (errBody) {
      // throw original error (with both attempts for easier debugging upstream)
      errRoute.attempts = { route: errRoute?.response?.data ?? errRoute.message, body: errBody?.response?.data ?? errBody.message };
      throw errRoute;
    }
  }
};
export const updateTicket = (id, data) => api.put(`/tickets/${id}`, data).then(r => r.data);
export const resolveTicket = (id) => api.put(`/tickets/${id}/status/Resolved`).then(r => r.data);
export const closeTicket = (id) => api.put(`/tickets/${id}/close`).then(r => r.data);
export const deleteTicket = (id) => api.delete(`/tickets/${id}`).then(r => r.data);
