const STATUS_STYLE = {
  correct: {
    border: "3px solid var(--correct)",
    background: "rgba(229,62,62,.15)",
  },
  misplaced: {
    border: "3px solid var(--misplaced)",
    background: "rgba(214,158,46,.15)",
    borderRadius: "50%",
  },
  absent: { border: "none", background: "var(--absent)", opacity: 0.8 },
  active: { border: "2px solid var(--primary)", background: "var(--surface2)" },
  empty: { border: "2px solid var(--border)", background: "transparent" },
};

export default function GameGrid({
  guesses,
  currentGuess,
  wordLength,
  maxAttempts,
  currentRow,
}) {
  const rows = Array(maxAttempts)
    .fill(null)
    .map((_, r) => {
      if (r < guesses.length) return guesses[r];
      if (r === currentRow) {
        const cells = currentGuess
          .split("")
          .map((letter, i) => ({ letter, status: "active" }));
        while (cells.length < wordLength)
          cells.push({ letter: "", status: "empty" });
        return cells;
      }
      return Array(wordLength).fill({ letter: "", status: "empty" });
    });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        alignItems: "center",
      }}
    >
      {rows.map((row, ri) => (
        <div key={ri} style={{ display: "flex", gap: "6px" }}>
          {(Array.isArray(row)
            ? row
            : Array(wordLength).fill({ letter: "", status: "empty" })
          ).map((cell, ci) => {
            const st = STATUS_STYLE[cell.status] || STATUS_STYLE.empty;
            const isNew = ri < guesses.length && guesses[ri];
            return (
              <div
                key={ci}
                style={{
                  width: Math.min(52, Math.floor(340 / wordLength)),
                  height: Math.min(52, Math.floor(340 / wordLength)),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  letterSpacing: 1,
                  borderRadius: cell.status === "misplaced" ? "50%" : "6px",
                  animation: isNew
                    ? `flip .4s ease ${ci * 0.1}s both`
                    : undefined,
                  transition: "all .15s",
                  ...st,
                }}
              >
                {cell.letter}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
