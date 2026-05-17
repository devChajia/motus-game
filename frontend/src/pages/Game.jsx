import { useState, useEffect, useCallback } from "react";
import { api } from "../services/api.js";
import GameGrid from "../components/GameGrid.jsx";
import Keyboard from "../components/Keyboard.jsx";

const DIFFICULTIES = [
  { key: "facile", label: "Facile", desc: "4-6 lettres", color: "#38a169" },
  { key: "moyen", label: "Moyen", desc: "7-8 lettres", color: "#d69e2e" },
  {
    key: "difficile",
    label: "Difficile",
    desc: "9+ lettres",
    color: "#e53e3e",
  },
];

export default function Game() {
  const [phase, setPhase] = useState("setup"); // setup | playing | done
  const [difficulty, setDifficulty] = useState("moyen");
  const [game, setGame] = useState(null); // { gameId, firstLetter, wordLength, maxAttempts }
  const [guesses, setGuesses] = useState([]);
  const [current, setCurrent] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [usedLetters, setUsedLetters] = useState({});
  const [shake, setShake] = useState(false);

  // Build usedLetters map from past guesses
  const updateUsed = (feedback) => {
    setUsedLetters((prev) => {
      const next = { ...prev };
      feedback.forEach(({ letter, status }) => {
        const cur = next[letter];
        if (cur === "correct") return;
        if (cur === "misplaced" && status === "absent") return;
        next[letter] = status;
      });
      return next;
    });
  };

  const startGame = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.game.start({ difficulty });
      setGame(data);
      // First letter is always shown as correct
      const firstCell = [{ letter: data.firstLetter, status: "correct" }];
      setCurrent(data.firstLetter);
      setGuesses([]);
      setUsedLetters({ [data.firstLetter]: "correct" });
      setResult(null);
      setPhase("playing");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitGuess = useCallback(async () => {
    if (!game || loading) return;
    if (current.length !== game.wordLength) {
      setShake(true);
      setError(`Le mot doit avoir ${game.wordLength} lettres.`);
      setTimeout(() => {
        setShake(false);
        setError("");
      }, 600);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await api.game.guess({
        gameId: game.gameId,
        guess: current,
      });
      const newGuesses = [...guesses, data.feedback];
      setGuesses(newGuesses);
      updateUsed(data.feedback);
      if (data.gameOver) {
        setResult(data);
        setPhase("done");
      } else {
        setCurrent(game.firstLetter);
      }
    } catch (err) {
      setError(err.message);
      setShake(true);
      setTimeout(() => setShake(false), 600);
    } finally {
      setLoading(false);
    }
  }, [game, current, guesses, loading]);

  // Keyboard handler
  const handleKey = useCallback(
    (key) => {
      if (phase !== "playing" || loading) return;
      if (key === "⌫") {
        setCurrent((c) => (c.length > 1 ? c.slice(0, -1) : game.firstLetter));
      } else if (key === "↵") {
        submitGuess();
      } else if (/^[A-Z]$/.test(key) && current.length < game.wordLength) {
        setCurrent((c) => c + key);
      }
    },
    [phase, loading, game, current, submitGuess],
  );

  // Physical keyboard
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toUpperCase();
      if (e.key === "Backspace") handleKey("⌫");
      else if (e.key === "Enter") handleKey("↵");
      else if (/^[A-ZÉÈÊËÀÂÙÛÜÎÏÔŒÇ]$/.test(k)) handleKey(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleKey]);

  // ── Setup screen ────────────────────────────────────────────────────────────
  if (phase === "setup")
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
        <div
          className="card"
          style={{ maxWidth: 420, width: "100%", textAlign: "center" }}
        >
          <h2 style={{ fontSize: "1.8rem", marginBottom: ".4rem" }}>
            🎯 Nouvelle Partie
          </h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
            Choisissez votre niveau de difficulté
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: ".8rem",
              marginBottom: "1.5rem",
            }}
          >
            {DIFFICULTIES.map((d) => (
              <div
                key={d.key}
                onClick={() => setDifficulty(d.key)}
                style={{
                  padding: "1rem 1.2rem",
                  border: `2px solid ${difficulty === d.key ? d.color : "var(--border)"}`,
                  borderRadius: "10px",
                  cursor: "pointer",
                  background:
                    difficulty === d.key ? `${d.color}18` : "var(--surface2)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  transition: "all .15s",
                }}
              >
                <span style={{ fontWeight: 600 }}>{d.label}</span>
                <span style={{ color: d.color, fontSize: ".85rem" }}>
                  {d.desc}
                </span>
              </div>
            ))}
          </div>

          {error && (
            <p className="error-msg" style={{ marginBottom: "1rem" }}>
              {error}
            </p>
          )}
          <button
            className="btn-primary"
            onClick={startGame}
            disabled={loading}
            style={{ width: "100%", fontSize: "1.1rem", padding: ".9rem" }}
          >
            {loading ? "Chargement…" : "🚀 Jouer !"}
          </button>
        </div>
      </div>
    );

  // ── Playing / Done ──────────────────────────────────────────────────────────
  const diff = DIFFICULTIES.find((d) => d.key === difficulty);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "1.5rem 1rem",
        gap: "1rem",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          gap: "1.5rem",
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            background: diff?.color + "30",
            color: diff?.color,
            padding: ".3rem .8rem",
            borderRadius: "20px",
            fontSize: ".85rem",
            fontWeight: 600,
          }}
        >
          {diff?.label} · {game?.wordLength} lettres
        </span>
        <span style={{ color: "var(--text-muted)", fontSize: ".9rem" }}>
          {guesses.length}/{game?.maxAttempts} tentatives
        </span>
      </div>

      {/* Hint */}
      {phase === "playing" && (
        <p style={{ color: "var(--text-muted)", fontSize: ".85rem" }}>
          Commence par{" "}
          <strong style={{ color: "var(--correct)" }}>
            {game?.firstLetter}
          </strong>{" "}
          · Tapez votre mot et appuyez sur ↵
        </p>
      )}

      {/* Grid */}
      <div style={{ animation: shake ? "shake .4s" : undefined }}>
        <GameGrid
          guesses={guesses}
          currentGuess={current}
          wordLength={game?.wordLength || 6}
          maxAttempts={game?.maxAttempts || 6}
          currentRow={guesses.length}
        />
      </div>

      {error && phase === "playing" && <p className="error-msg">{error}</p>}

      {/* Done overlay */}
      {phase === "done" && result && (
        <div
          className="card"
          style={{
            maxWidth: 360,
            width: "100%",
            textAlign: "center",
            border: `1px solid ${result.won ? "var(--win)" : "var(--correct)"}`,
          }}
        >
          <div style={{ fontSize: "2.5rem", marginBottom: ".5rem" }}>
            {result.won ? "🎉" : "😔"}
          </div>
          <h3
            style={{
              fontSize: "1.3rem",
              color: result.won ? "var(--win)" : "var(--correct)",
            }}
          >
            {result.won ? "Bravo !" : "Dommage…"}
          </h3>
          {!result.won && (
            <p style={{ marginTop: ".4rem", color: "var(--text-muted)" }}>
              Le mot était{" "}
              <strong style={{ color: "var(--text)" }}>{result.secret}</strong>
            </p>
          )}
          {result.won && (
            <p style={{ fontSize: "1.1rem", marginTop: ".5rem" }}>
              Score :{" "}
              <strong style={{ color: "var(--primary)" }}>
                {result.score} pts
              </strong>
            </p>
          )}
          <button
            className="btn-primary"
            onClick={() => {
              setPhase("setup");
              setCurrent("");
              setGuesses([]);
            }}
            style={{ width: "100%", marginTop: "1rem" }}
          >
            Rejouer 🔁
          </button>
        </div>
      )}

      {/* Keyboard */}
      {phase === "playing" && (
        <Keyboard onKey={handleKey} usedLetters={usedLetters} />
      )}
    </div>
  );
}
