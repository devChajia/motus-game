import { useState, useEffect } from "react";
import { api } from "../services/api.js";

function Medal({ rank }) {
  if (rank === 1) return <span>🥇</span>;
  if (rank === 2) return <span>🥈</span>;
  if (rank === 3) return <span>🥉</span>;
  return (
    <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>#{rank}</span>
  );
}

export default function Scores() {
  const [tab, setTab] = useState("leaderboard");
  const [board, setBoard] = useState([]);
  const [personal, setPersonal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.scores.leaderboard(), api.scores.me()])
      .then(([lb, me]) => {
        setBoard(lb);
        setPersonal(me);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "4rem",
          color: "var(--text-muted)",
        }}
      >
        Chargement…
      </div>
    );

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "1.5rem 1rem" }}>
      <h1
        style={{
          textAlign: "center",
          fontSize: "1.8rem",
          marginBottom: "1.5rem",
        }}
      >
        Classement
      </h1>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: ".5rem",
          marginBottom: "1.5rem",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          padding: "4px",
        }}
      >
        {[
          ["leaderboard", "🌍 Global"],
          ["me", "👤 Mes stats"],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            style={{
              flex: 1,
              padding: ".6rem",
              borderRadius: "8px",
              fontWeight: 600,
              background: tab === k ? "var(--primary)" : "transparent",
              color: tab === k ? "#fff" : "var(--text-muted)",
              border: "none",
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Leaderboard */}
      {tab === "leaderboard" && (
        <div style={{ display: "flex", flexDirection: "column", gap: ".6rem" }}>
          {board.length === 0 && (
            <p style={{ textAlign: "center", color: "var(--text-muted)" }}>
              Aucun score pour le moment.
            </p>
          )}
          {board.map((row, i) => (
            <div
              key={i}
              className="card"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                padding: "1rem 1.2rem",
              }}
            >
              <div
                style={{ width: 36, textAlign: "center", fontSize: "1.2rem" }}
              >
                <Medal rank={i + 1} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{row.pseudo}</div>
                <div style={{ fontSize: ".8rem", color: "var(--text-muted)" }}>
                  {row.wins} victoires · moy. {row.avg_attempts} essais
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontWeight: 700,
                    color: "var(--primary)",
                    fontSize: "1.1rem",
                  }}
                >
                  {Number(row.total_score).toLocaleString()} pts
                </div>
                <div style={{ fontSize: ".75rem", color: "var(--text-muted)" }}>
                  {row.total_games} parties
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Personal stats */}
      {tab === "me" && personal && (
        <div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            {[
              {
                label: "Parties jouées",
                value: personal.stats.total_games,
                icon: "🎮",
              },
              { label: "Victoires", value: personal.stats.wins, icon: "🏆" },
              {
                label: "Score total",
                value: Number(personal.stats.total_score).toLocaleString(),
                icon: "⭐",
              },
              {
                label: "Meilleur score",
                value: personal.stats.best_score,
                icon: "🔥",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="card"
                style={{ textAlign: "center", padding: "1rem" }}
              >
                <div style={{ fontSize: "1.8rem" }}>{s.icon}</div>
                <div
                  style={{
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    margin: ".2rem 0",
                  }}
                >
                  {s.value ?? 0}
                </div>
                <div style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ marginBottom: "1rem", color: "var(--text-muted)" }}>
            Dernières parties
          </h3>
          <div
            style={{ display: "flex", flexDirection: "column", gap: ".5rem" }}
          >
            {personal.recent.length === 0 && (
              <p style={{ color: "var(--text-muted)" }}>Aucune partie jouée.</p>
            )}
            {personal.recent.map((s, i) => (
              <div
                key={i}
                className="card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  padding: ".8rem 1rem",
                }}
              >
                <span style={{ fontSize: "1.2rem" }}>
                  {s.won ? "OK" : "X"}
                </span>
                <div style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600 }}>{s.word}</span>
                  <span
                    style={{
                      marginLeft: ".5rem",
                      fontSize: ".8rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    ({s.difficulte}) · {s.attempts} essai
                    {s.attempts > 1 ? "s" : ""}
                  </span>
                </div>
                <span style={{ fontWeight: 700, color: "var(--primary)" }}>
                  {s.score} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
