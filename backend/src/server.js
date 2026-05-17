require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

// ── Swagger ───────────────────────────────────────────────────────────────────
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Motus API",
      version: "1.0.0",
      description:
        "API RESTful pour le jeu Motus — authentification, partie et classement.",
    },
    servers: [
      { url: `http://localhost:${PORT}`, description: "Développement" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  },
  apis: ["./src/routes/*.js"],
});
app.use("/swagger", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/swagger.json", (_, res) => res.json(swaggerSpec));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", require("./routes/auth"));
app.use("/api/game", require("./routes/game"));
app.use("/api/scores", require("./routes/scores"));

app.get("/", (_, res) =>
  res.json({
    message: "Motus API is running!",
    docs: `http://localhost:${PORT}/swagger`,
    frontend: "http://localhost",
  }),
);

app.get("/health", (_, res) =>
  res.json({ status: "ok", timestamp: new Date() }),
);

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Une erreur interne est survenue." });
});

app.listen(PORT, () => {
  console.log(`Motus API running on http://localhost:${PORT}`);
  console.log(`Swagger docs: http://localhost:${PORT}/swagger`);
  console.log(`Frontend: http://localhost`);
});

module.exports = app;
