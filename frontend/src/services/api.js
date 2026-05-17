const BASE = "/api";

function getToken() {
  return localStorage.getItem("motus_token");
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Erreur réseau");
  return data;
}

export const api = {
  auth: {
    register: (body) =>
      request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    login: (body) =>
      request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    me: () => request("/auth/me"),
  },
  game: {
    start: (body) =>
      request("/game/start", { method: "POST", body: JSON.stringify(body) }),
    guess: (body) =>
      request("/game/guess", { method: "POST", body: JSON.stringify(body) }),
    history: () => request("/game/history"),
  },
  scores: {
    leaderboard: () => request("/scores/leaderboard"),
    me: () => request("/scores/me"),
  },
};
