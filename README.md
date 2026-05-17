#  Motus Game

Implémentation complète du jeu Motus — trouvez le mot en 6 essais.


## Démarrage rapide (Docker)

```bash
# 1. Cloner le projet
git clone https://github.com/devChajia/motus-game.git
cd motus-game

# 2. Configurer les variables d'environnement
cp .env.example .env

# 3. Lancer tous les services
docker compose up --build

# L'application est disponible sur :
#   Frontend  → http://localhost
#   Backend   → http://localhost:3000
#   Swagger   → http://localhost:3000/swagger
```

---

## Architecture

```
motus-game/
├── backend/            # API Node.js / Express
│   └── src/
│       ├── db/         # Pool PostgreSQL + schéma SQL
│       ├── middleware/  # Authentification JWT
│       ├── routes/      # auth · game · scores
│       └── server.js   # Point d'entrée + Swagger
│
├── frontend/           # React 18 + Vite
│   └── src/
│       ├── pages/       # Login · Register · Game · Scores
│       ├── components/  # GameGrid · Keyboard
│       └── services/    # Couche API (fetch)
│
├── docker-compose.yml  # Orchestration 3 services
└── .env.example        # Variables d'environnement
```

### Stack technique

| Couche      | Technologie               |
|-------------|---------------------------|
| Frontend    | React 18, Vite, React Router |
| Backend     | Node.js, Express 4        |
| Base de données | PostgreSQL 15          |
| Auth        | JWT + bcrypt              |
| API externe | [trouve-mot.fr](https://trouve-mot.fr) (mots français) |
| Docs API    | Swagger / OpenAPI 3.0     |
| Infra       | Docker + Docker Compose   |

---

##  Règles du jeu

- 6 tentatives pour deviner le mot secret
- La première lettre est toujours révélée
- Après chaque tentative :
  - Carré rouge = lettre bien placée
  - Cercle jaune = lettre présente mais mal placée
  - Fond bleu = lettre absente du mot

### Calcul du score

```
Score = max(100, 1000 - (tentatives - 1) × 150)
```

| Tentatives | Score |
|------------|-------|
| 1          | 1000  |
| 2          | 850   |
| 3          | 700   |
| 4          | 550   |
| 5          | 400   |
| 6          | 250   |
| Échec      | 0     |

---

## Schéma de la base de données

### Modifications apportées au schéma original

| Modification | Justification |
| `numero_secu` supprimé de `users` | Donnée sensible inutile pour un jeu |
| `email` ajouté à `users` | Nécessaire pour l'authentification |
| `Didword` fusionnée dans `words` | Évite une jointure inutile |
| Table `games` ajoutée | Suivi détaillé de chaque partie |
| `login` → `user_id` (FK) dans `scores` | Cohérence relationnelle |
| `wall_of_fame` est maintenant un BOOLEAN | Stockage correct du type |

---sql
users    (id, pseudo, email, password, created_at)
words    (id, word, longueur, difficulte)
games    (id, user_id→, word_id→, attempts, won, started_at, ended_at)
scores   (id, user_id→, game_id→, score, wall_of_fame, created_at)
```

---

## API — Endpoints principaux

| Méthode | Route                  | Auth | Description               |
|---------|------------------------|------|---------------------------|
| POST    | /api/auth/register     | —    | Créer un compte           |
| POST    | /api/auth/login        | —    | Connexion                 |
| GET     | /api/auth/me           | ok   | Profil joueur             |
| POST    | /api/game/start        | ok   | Démarrer une partie       |
| POST    | /api/game/guess        | ok   | Soumettre une tentative   |
| GET     | /api/game/history      | ok   | Historique des parties    |
| GET     | /api/scores/leaderboard| —    | Classement global         |
| GET     | /api/scores/me         | ok   | Mes statistiques          |

Documentation complète : http://localhost:3000/swagger

---

## 🔧 Développement sans Docker

```bash
# Backend
cd backend && cp ../.env.example .env
npm install
npm run dev   # http://localhost:3000

# Frontend (autre terminal)
cd frontend
npm install
npm run dev   # http://localhost:5173
```

Prérequis : Node.js ≥ 20, PostgreSQL ≥ 15 lancé localement.
