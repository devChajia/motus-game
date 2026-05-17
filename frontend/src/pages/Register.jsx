import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api.js";
import { useAuth } from "../App.jsx";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    pseudo: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm)
      return setError("Les mots de passe ne correspondent pas.");
    setLoading(true);
    try {
      const { token, user } = await api.auth.register({
        pseudo: form.pseudo,
        email: form.email,
        password: form.password,
      });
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
      <div className="card" style={{ width: "100%", maxWidth: 420 }}>
        <h1
          style={{
            textAlign: "center",
            marginBottom: ".5rem",
            fontSize: "1.6rem",
          }}
        >
          Créer un compte
        </h1>
        <p
          style={{
            textAlign: "center",
            color: "var(--text-muted)",
            marginBottom: "1.5rem",
            fontSize: ".9rem",
          }}
        >
          Rejoignez la communauté Motus
        </p>

        <form
          onSubmit={submit}
          style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
        >
          {[
            {
              name: "pseudo",
              label: "Pseudo",
              type: "text",
              placeholder: "Joueur42",
            },
            {
              name: "email",
              label: "Email",
              type: "email",
              placeholder: "votre@email.com",
            },
            {
              name: "password",
              label: "Mot de passe",
              type: "password",
              placeholder: "Min. 8 caractères",
            },
            {
              name: "confirm",
              label: "Confirmer le mot de passe",
              type: "password",
              placeholder: "••••••••",
            },
          ].map((f) => (
            <div key={f.name}>
              <label
                style={{
                  display: "block",
                  marginBottom: ".4rem",
                  fontSize: ".875rem",
                  color: "var(--text-muted)",
                }}
              >
                {f.label}
              </label>
              <input
                name={f.name}
                type={f.type}
                value={form[f.name]}
                onChange={handle}
                placeholder={f.placeholder}
                required
              />
            </div>
          ))}

          {error && <p className="error-msg">{error}</p>}

          <button
            className="btn-primary"
            type="submit"
            disabled={loading}
            style={{ width: "100%", marginTop: ".5rem" }}
          >
            {loading ? "Création…" : "Créer mon compte"}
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
          Déjà un compte ? <Link to="/login">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
