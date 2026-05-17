const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Créer un nouveau compte joueur
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [pseudo, email, password]
 *             properties:
 *               pseudo:   { type: string, example: "Joueur42" }
 *               email:    { type: string, example: "joueur@mail.com" }
 *               password: { type: string, example: "MotDePasse123!" }
 *     responses:
 *       201: { description: Compte créé avec succès }
 *       400: { description: Données invalides ou pseudo/email déjà pris }
 */
router.post("/register", async (req, res) => {
  const { pseudo, email, password } = req.body;
  if (!pseudo || !email || !password)
    return res.status(400).json({ error: "Tous les champs sont requis." });
  if (password.length < 8)
    return res
      .status(400)
      .json({ error: "Le mot de passe doit contenir au moins 8 caractères." });

  try {
    const hash = await bcrypt.hash(password, 12);
    const result = await db.query(
      "INSERT INTO users (pseudo, email, password) VALUES ($1, $2, $3) RETURNING id, pseudo, email, created_at",
      [pseudo.trim(), email.trim().toLowerCase(), hash],
    );
    const user = result.rows[0];
    const token = jwt.sign(
      { id: user.id, pseudo: user.pseudo },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    res
      .status(201)
      .json({
        token,
        user: { id: user.id, pseudo: user.pseudo, email: user.email },
      });
  } catch (err) {
    if (err.code === "23505") {
      const field = err.detail.includes("pseudo") ? "pseudo" : "email";
      return res.status(400).json({ error: `Ce ${field} est déjà utilisé.` });
    }
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Connexion d'un joueur
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Connexion réussie, retourne un token JWT }
 *       401: { description: Identifiants incorrects }
 */
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email et mot de passe requis." });

  try {
    const result = await db.query("SELECT * FROM users WHERE email = $1", [
      email.toLowerCase(),
    ]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res
        .status(401)
        .json({ error: "Email ou mot de passe incorrect." });

    const token = jwt.sign(
      { id: user.id, pseudo: user.pseudo },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    res.json({
      token,
      user: { id: user.id, pseudo: user.pseudo, email: user.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Récupérer le profil du joueur connecté
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Profil utilisateur }
 *       401: { description: Non authentifié }
 */
router.get("/me", require("../middleware/auth"), async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id, pseudo, email, created_at FROM users WHERE id = $1",
      [req.user.id],
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

module.exports = router;
