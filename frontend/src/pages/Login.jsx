import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api.js";
import { useAuth } from "../App.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { token, user } = await api.auth.login(form);
      login(token, user);
      navigate("/game");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "calc(100vh - 56px)",
        padding: "1rem",
      }}
    >
      <div className="card" style={{ width: "100%", maxWidth: 400 }}>
        <h1
          style={{
            textAlign: "center",
            marginBottom: ".5rem",
            fontSize: "1.6rem",
          }}
        >
          Connexion
        </h1>
        <p
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            marginBottom: "1.5rem",
            fontSize: ".9rem",
          }}
        >
          Connectez-vous pour jouer au Motus
        </p>

        <form
          onSubmit={submit}
          style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
        >
          <div>
            <label
              style={{
                display: "block",
                marginBottom: ".4rem",
                fontSize: ".875rem",
                color: "var(--text-muted)",
              }}
            >
              Email
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handle}
              placeholder="votre@email.com"
              required
            />
          </div>
          <div>
            <label
              style={{
                display: "block",
                marginBottom: ".4rem",
                fontSize: ".875rem",
                color: "var(--text-muted)",
              }}
            >
              Mot de passe
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handle}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button
            className="btn-primary"
            type="submit"
            disabled={loading}
            style={{ width: "100%", marginTop: ".5rem" }}
          >
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "1.2rem",
            fontSize: ".875rem",
            color: "var(--text-muted)",
          }}
        >
          Pas encore de compte ?{" "}
          <Link to="/register" style={{ color: "var(--primary)" }}>
            S'inscrire
          </Link>
        </p>
      </div>
    </div>
  );
}
