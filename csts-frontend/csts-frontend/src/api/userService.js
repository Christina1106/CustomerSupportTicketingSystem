// src/api/userService.js
import api from "./api";

export const login = (data) => api.post("/auth/login", data).then(r => r.data);
export const register = (data) => api.post("/auth/register", data).then(r => r.data);

// Users (backend uses /api/users)
export const getAllUsers = () => api.get("/users").then(r => r.data); // Admin-only endpoint
export const getUserById = (id) => api.get(`/users/${id}`).then(r => r.data);
export const createUser = (payload) => api.post("/users", payload).then(r => r.data);
export const updateUser = (id, payload) => api.put(`/users/${id}`, payload).then(r => r.data);
export const deleteUser = (id) => api.delete(`/users/${id}`).then(r => r.data);

// Convenience wrappers used by UI
export const addAgent = (payload) => createUser({ ...payload, Role: "Agent" });
export const addAdmin = (payload) => createUser({ ...payload, Role: "Admin" });
export const activateUser = (id) => updateUser(id, { IsActive: true });
export const deactivateUser = (id) => updateUser(id, { IsActive: false });
