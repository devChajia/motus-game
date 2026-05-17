const router = require("express").Router();
const axios = require("axios");
const db = require("../db");
const auth = require("../middleware/auth");

const MAX_ATTEMPTS = 6;

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Fetch a word from the external API (trouve-mot.fr) with DB fallback */
async function fetchWord(difficulty) {
  const lengthMap = { facile: [4, 5, 6], moyen: [7, 8], difficile: [9, 10] };
  const lengths = lengthMap[difficulty] || lengthMap.moyen;

  // Try external API first
  try {
    const len = lengths[Math.floor(Math.random() * lengths.length)];
    const { data } = await axios.get(`https://trouve-mot.fr/api/size/${len}`, {
      timeout: 3000,
    });
    if (Array.isArray(data) && data.length) {
      const w = data[Math.floor(Math.random() * data.length)];
      const word = (w.mot || w.word || w)
        .toUpperCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      // Upsert into words table
      const existing = await db.query("SELECT id FROM words WHERE word = $1", [
        word,
      ]);
      if (existing.rows.length) return existing.rows[0];
      const ins = await db.query(
        "INSERT INTO words (word, longueur, difficulte) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id",
        [word, word.length, difficulty],
      );
      if (ins.rows.length) return { id: ins.rows[0].id, word };
    }
  } catch {
    /* fall through to DB */
  }

  // Fallback: random word from our seed table
  const result = await db.query(
    "SELECT id, word FROM words WHERE difficulte = $1 ORDER BY RANDOM() LIMIT 1",
    [difficulty],
  );
  if (!result.rows.length) throw new Error("Aucun mot disponible.");
  return result.rows[0];
}

/** Calculate per-letter feedback for a guess against the secret word */
function calculateFeedback(guess, secret) {
  const result = Array(secret.length).fill(null);
  const usedSecret = Array(secret.length).fill(false);

  // Pass 1: correct position (red)
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === secret[i]) {
      result[i] = { letter: guess[i], status: "correct" };
      usedSecret[i] = true;
    }
  }

  // Pass 2: wrong position (yellow) or absent (blue)
  for (let i = 0; i < guess.length; i++) {
    if (result[i]) continue;
    const idx = secret
      .split("")
      .findIndex((l, j) => !usedSecret[j] && l === guess[i]);
    if (idx !== -1) {
      result[i] = { letter: guess[i], status: "misplaced" };
      usedSecret[idx] = true;
    } else {
      result[i] = { letter: guess[i], status: "absent" };
    }
  }

  return result;
}

/** Calculate score based on attempts */
function calculateScore(attempts, won) {
  if (!won) return 0;
  return Math.max(100, 1000 - (attempts - 1) * 150);
}

// ─── Routes ─────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/game/start:
 *   post:
 *     summary: Démarrer une nouvelle partie
 *     tags: [Game]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               difficulty: { type: string, enum: [facile, moyen, difficile], default: moyen }
 *     responses:
 *       201:
 *         description: Partie créée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 gameId:      { type: integer }
 *                 firstLetter: { type: string }
 *                 wordLength:  { type: integer }
 *                 difficulty:  { type: string }
 *                 maxAttempts: { type: integer }
 */
router.post("/start", auth, async (req, res) => {
  const { difficulty = "moyen" } = req.body;
  const validDifficulties = ["facile", "moyen", "difficile"];
  if (!validDifficulties.includes(difficulty))
    return res.status(400).json({ error: "Difficulté invalide." });

  try {
    const wordRow = await fetchWord(difficulty);
    const word = wordRow.word.toUpperCase();

    const game = await db.query(
      "INSERT INTO games (user_id, word_id) VALUES ($1, $2) RETURNING id",
      [req.user.id, wordRow.id],
    );

    res.status(201).json({
      gameId: game.rows[0].id,
      firstLetter: word[0],
      wordLength: word.length,
      difficulty,
      maxAttempts: MAX_ATTEMPTS,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Impossible de démarrer la partie." });
  }
});

/**
 * @swagger
 * /api/game/guess:
 *   post:
 *     summary: Soumettre une tentative
 *     tags: [Game]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [gameId, guess]
 *             properties:
 *               gameId: { type: integer }
 *               guess:  { type: string, example: "MONDE" }
 *     responses:
 *       200:
 *         description: Résultat de la tentative
 */
router.post("/guess", auth, async (req, res) => {
  const { gameId, guess } = req.body;
  if (!gameId || !guess)
    return res.status(400).json({ error: "gameId et guess sont requis." });

  const normalizedGuess = guess
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  try {
    // Fetch game, ensure it belongs to user and is not finished
    const gameResult = await db.query(
      `SELECT g.id, g.attempts, g.won, g.ended_at, w.word
       FROM games g JOIN words w ON w.id = g.word_id
       WHERE g.id = $1 AND g.user_id = $2`,
      [gameId, req.user.id],
    );
    if (!gameResult.rows.length)
      return res.status(404).json({ error: "Partie introuvable." });

    const game = gameResult.rows[0];
    if (game.ended_at)
      return res.status(400).json({ error: "Cette partie est déjà terminée." });

    const secret = game.word.toUpperCase();

    if (normalizedGuess.length !== secret.length)
      return res
        .status(400)
        .json({ error: `Le mot doit avoir ${secret.length} lettres.` });

    const attempts = game.attempts + 1;
    const feedback = calculateFeedback(normalizedGuess, secret);
    const won = normalizedGuess === secret;
    const gameOver = won || attempts >= MAX_ATTEMPTS;
    const score = gameOver ? calculateScore(attempts, won) : null;

    // Update game
    await db.query(
      `UPDATE games SET attempts = $1, won = $2, ended_at = $3 WHERE id = $4`,
      [attempts, won, gameOver ? new Date() : null, gameId],
    );

    // Save score if game over
    if (gameOver && score !== null) {
      const isTopScore = score >= 700;
      await db.query(
        "INSERT INTO scores (user_id, game_id, score, wall_of_fame) VALUES ($1, $2, $3, $4)",
        [req.user.id, gameId, score, isTopScore],
      );
    }

    res.json({
      feedback,
      attempts,
      maxAttempts: MAX_ATTEMPTS,
      won,
      gameOver,
      score: gameOver ? score : undefined,
      secret: gameOver && !won ? secret : undefined,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

/**
 * @swagger
 * /api/game/history:
 *   get:
 *     summary: Historique des parties du joueur
 *     tags: [Game]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des parties
 */
router.get("/history", auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT g.id, w.word, w.difficulte, g.attempts, g.won, g.started_at, g.ended_at,
              s.score
       FROM games g
       JOIN words w ON w.id = g.word_id
       LEFT JOIN scores s ON s.game_id = g.id
       WHERE g.user_id = $1
       ORDER BY g.started_at DESC
       LIMIT 20`,
      [req.user.id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

module.exports = router;
