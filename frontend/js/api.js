// Include this file in each HTML page before page-specific integration scripts.
// Example: <script src="js/api.js"></script>
window.PathPilotAPI = (() => {
  const API_BASE = "http://localhost:5000/api";
  const TOKEN_KEY = "pathpilot_token";

  function token() { return localStorage.getItem(TOKEN_KEY); }
  function saveSession(payload) {
    if (payload.token) localStorage.setItem(TOKEN_KEY, payload.token);
    if (payload.user) localStorage.setItem("pathpilot_user", JSON.stringify(payload.user));
  }
  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("pathpilot_user");
    window.location.href = "login.html";
  }
  async function request(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && path !== "/auth/login" && path !== "/auth/register") {
        localStorage.removeItem(TOKEN_KEY);
      }
      throw new Error(payload.message || "Request failed.");
    }
    return payload;
  }
  async function register(formData) {
    const result = await request("/auth/register", { method: "POST", body: JSON.stringify(formData) });
    saveSession(result); return result;
  }
  async function login(email, password) {
    const result = await request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    saveSession(result); return result;
  }
  async function me() { return request("/auth/me"); }
  async function saveRecord(type, title, data) {
    return request("/records", { method: "POST", body: JSON.stringify({ type, title, data }) });
  }
  async function getRecords(type) {
    return request(`/records${type ? `?type=${encodeURIComponent(type)}` : ""}`);
  }
  return { request, register, login, me, logout, saveRecord, getRecords, isSignedIn: () => !!token() };
})();
