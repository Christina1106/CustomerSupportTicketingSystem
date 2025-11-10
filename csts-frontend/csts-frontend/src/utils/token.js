// src/utils/token.js
// Canonical, robust JWT payload decoder and helpers for the app.

export function parseJwt(token) {
  if (!token) return null;
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    // atob exists in browser; safe fallback for Node (not needed in frontend)
    const json = typeof window !== "undefined" ? window.atob(base64) : Buffer.from(base64, "base64").toString("utf8");
    return JSON.parse(json);
  } catch (e) {
    // do not throw — return null so callers handle missing claims gracefully
    // console.warn("parseJwt failed", e);
    return null;
  }
}

function toRoleArray(raw) {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw.map(String).map(s => s.trim()).filter(Boolean);
  const s = String(raw).trim();
  if (!s) return [];
  return s.split(/[,;]+/).map(x => x.trim()).filter(Boolean);
}

function pickPreferredRole(arr) {
  if (!arr || arr.length === 0) return null;
  const lower = arr.map(x => x.toLowerCase());
  const findContains = (needle) => {
    for (let i = 0; i < lower.length; i++) if (lower[i].includes(needle)) return arr[i];
    return null;
  };
  return findContains("admin") || findContains("agent") || findContains("customer") || arr[0];
}

export function getRoleFromToken(token) {
  const p = parseJwt(token);
  if (!p) return null;
  const candidates = [
    p.role, p.Role, p.roles, p.Roles,
    p["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"],
    p["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role"]
  ];
  // flatten and gather
  const gathered = [].concat(...candidates.map(toRoleArray)).filter(Boolean);
  const chosen = pickPreferredRole(gathered);
  return chosen ? String(chosen) : null;
}

export function getUserIdFromToken(token) {
  const p = parseJwt(token);
  if (!p) return null;
  return (
    p.userId ??
    p.UserId ??
    p.sub ??
    p.nameid ??
    p["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ??
    null
  );
}

export function getNameFromToken(token) {
  const p = parseJwt(token);
  if (!p) return null;
  return p.unique_name ?? p.name ?? p.fullName ?? p.FullName ?? p.given_name ?? p.email ?? null;
}
