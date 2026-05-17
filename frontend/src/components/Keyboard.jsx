const ROWS = [
  ["A", "Z", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["Q", "S", "D", "F", "G", "H", "J", "K", "L", "M"],
  ["⌫", "W", "X", "C", "V", "B", "N", "↵"],
];

export default function Keyboard({ onKey, usedLetters }) {
  const getColor = (key) => {
    if (!usedLetters) return undefined;
    const status = usedLetters[key];
    if (status === "correct")
      return { background: "var(--correct)", color: "#fff" };
    if (status === "misplaced")
      return { background: "var(--misplaced)", color: "#fff" };
    if (status === "absent")
      return { background: "var(--absent)", color: "#fff", opacity: 0.7 };
    return undefined;
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        alignItems: "center",
        marginTop: "1rem",
      }}
    >
      {ROWS.map((row, ri) => (
        <div key={ri} style={{ display: "flex", gap: "4px" }}>
          {row.map((key) => {
            const isSpecial = key === "⌫" || key === "↵";
            const color = isSpecial ? undefined : getColor(key);
            return (
              <button
                key={key}
                onClick={() => onKey(key)}
                style={{
                  width: isSpecial ? 52 : 36,
                  height: 46,
                  borderRadius: "6px",
                  fontWeight: 700,
                  fontSize: isSpecial ? ".85rem" : "1rem",
                  background: color?.background || "var(--surface2)",
                  color: color?.color || "var(--text)",
                  border: "1px solid var(--border)",
                  opacity: color?.opacity,
                  transition: "all .15s",
                  userSelect: "none",
                }}
              >
                {key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
