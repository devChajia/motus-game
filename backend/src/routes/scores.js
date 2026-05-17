const router = require("express").Router();
const db = require("../db");
const auth = require("../middleware/auth");

/**
 * @swagger
 * /api/scores/leaderboard:
 *   get:
 *     summary: Classement général des joueurs (Wall of Fame)
 *     tags: [Scores]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Top joueurs
 */
router.get("/leaderboard", async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  try {
    const result = await db.query(
      `SELECT u.pseudo,
              SUM(s.score)                                          AS total_score,
              COUNT(CASE WHEN g.won THEN 1 END)                    AS wins,
              COUNT(g.id)                                           AS total_games,
              ROUND(AVG(g.attempts) FILTER (WHERE g.won), 2)       AS avg_attempts,
              MAX(s.score)                                          AS best_score
       FROM users u
       JOIN games g   ON g.user_id = u.id
       JOIN scores s  ON s.game_id = g.id
       GROUP BY u.id, u.pseudo
       ORDER BY total_score DESC
       LIMIT $1`,
      [limit],
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

/**
 * @swagger
 * /api/scores/me:
 *   get:
 *     summary: Statistiques et scores du joueur connecté
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stats personnelles
 */
router.get("/me", auth, async (req, res) => {
  try {
    const stats = await db.query(
      `SELECT
         COUNT(g.id)                                            AS total_games,
         COUNT(CASE WHEN g.won THEN 1 END)                     AS wins,
         COALESCE(SUM(s.score), 0)                             AS total_score,
         COALESCE(MAX(s.score), 0)                             AS best_score,
         ROUND(AVG(g.attempts) FILTER (WHERE g.won), 2)        AS avg_attempts
       FROM games g
       LEFT JOIN scores s ON s.game_id = g.id
       WHERE g.user_id = $1`,
      [req.user.id],
    );

    const recent = await db.query(
      `SELECT s.score, s.created_at, g.won, g.attempts, w.word, w.difficulte
       FROM scores s
       JOIN games g ON g.id = s.game_id
       JOIN words w ON w.id = g.word_id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC LIMIT 10`,
      [req.user.id],
    );

    res.json({ stats: stats.rows[0], recent: recent.rows });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

module.exports = router;
