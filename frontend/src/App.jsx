import { createContext, useContext, useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Game from "./pages/Game.jsx";
import Scores from "./pages/Scores.jsx";

// ── Auth Context ──────────────────────────────────────────────────────────────
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("motus_user"));
    } catch {
      return null;
    }
  });

  const login = (token, userData) => {
    localStorage.setItem("motus_token", token);
    localStorage.setItem("motus_user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("motus_token");
    localStorage.removeItem("motus_user");
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, login, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

// ── Nav ───────────────────────────────────────────────────────────────────────
function Nav() {
  const { user, logout } = useAuth();
  return (
    <nav
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: ".8rem 1.5rem",
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <Link
        to="/"
        style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--primary)" }}
      >
        Motus
      </Link>
      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
        {user ? (
          <>
            <Link
              to="/scores"
              style={{ color: "var(--text-muted)", fontSize: ".9rem" }}
            >
              Classement
            </Link>
            <span style={{ color: "var(--text-muted)", fontSize: ".9rem" }}>
               {user.pseudo}
            </span>
            <button
              className="btn-secondary"
              onClick={logout}
              style={{ fontSize: ".85rem", padding: ".4rem .9rem" }}
            >
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <Link to="/login">
              <button
                className="btn-secondary"
                style={{ fontSize: ".85rem", padding: ".4rem .9rem" }}
              >
                Connexion
              </button>
            </Link>
            <Link to="/register">
              <button
                className="btn-primary"
                style={{ fontSize: ".85rem", padding: ".4rem .9rem" }}
              >
                Inscription
              </button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

// ── Protected Route ───────────────────────────────────────────────────────────
function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// ── Home / redirect ───────────────────────────────────────────────────────────
function Home() {
  const { user } = useAuth();
  return user ? (
    <Navigate to="/game" replace />
  ) : (
    <Navigate to="/login" replace />
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Nav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/game"
            element={
              <Protected>
                <Game />
              </Protected>
            }
          />
          <Route
            path="/scores"
            element={
              <Protected>
                <Scores />
              </Protected>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
