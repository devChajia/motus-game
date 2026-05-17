-- ============================================================
--  MOTUS GAME — Schéma de base de données
--  Modifications par rapport au schéma original :
--
--  1. Table Users :
--     - Supprimé : numero_secu  (donnée sensible inutile pour un jeu)
--     - Ajouté   : email UNIQUE NOT NULL (nécessaire pour l'auth)
--     - Ajouté   : id SERIAL PRIMARY KEY (clé primaire explicite)
--     - Ajouté   : created_at TIMESTAMP
--     - Le champ password est désormais stocké haché (bcrypt)
--
--  2. Table Mots (Words) :
--     - Ajouté   : word VARCHAR (le mot en lui-même)
--     - Ajouté   : longueur INT (fusionné depuis Didword)
--     - Ajouté   : difficulte VARCHAR (fusionné depuis Didword)
--
--  3. Suppression de la table Didword :
--     - Ses champs (longueur, difficulte) sont directement dans Words
--
--  4. Table Scores :
--     - Renommé  : login → user_id (FK vers Users)
--     - Renommé  : "Wall of Fame" → wall_of_fame BOOLEAN
--     - Ajouté   : score INT, game_id FK, created_at
--
--  5. Nouvelle table Games :
--     - Suit chaque partie individuellement
--     - Lie user_id, word_id, nb tentatives, victoire, timestamps
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------------------------------------------------------
-- Table : users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id         SERIAL PRIMARY KEY,
    pseudo     VARCHAR(50)  UNIQUE NOT NULL,
    email      VARCHAR(150) UNIQUE NOT NULL,
    password   VARCHAR(255) NOT NULL,             -- bcrypt hash
    created_at TIMESTAMP DEFAULT NOW()
);

-- --------------------------------------------------------
-- Table : words  (fusion de Mots + Didword)
-- --------------------------------------------------------
CREATE TYPE difficulte_enum AS ENUM ('facile', 'moyen', 'difficile');

CREATE TABLE IF NOT EXISTS words (
    id         SERIAL PRIMARY KEY,
    word       VARCHAR(30)     NOT NULL,
    longueur   INT             NOT NULL,
    difficulte difficulte_enum NOT NULL
);

-- --------------------------------------------------------
-- Table : games  (nouvelle — suivi des parties)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS games (
    id         SERIAL PRIMARY KEY,
    user_id    INT REFERENCES users(id) ON DELETE CASCADE,
    word_id    INT REFERENCES words(id),
    attempts   INT DEFAULT 0,
    won        BOOLEAN DEFAULT FALSE,
    started_at TIMESTAMP DEFAULT NOW(),
    ended_at   TIMESTAMP
);

-- --------------------------------------------------------
-- Table : scores
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS scores (
    id           SERIAL PRIMARY KEY,
    user_id      INT REFERENCES users(id) ON DELETE CASCADE,
    game_id      INT REFERENCES games(id) ON DELETE CASCADE,
    score        INT NOT NULL DEFAULT 0,
    wall_of_fame BOOLEAN DEFAULT FALSE,
    created_at   TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_scores_user   ON scores(user_id);
CREATE INDEX IF NOT EXISTS idx_scores_score  ON scores(score DESC);
CREATE INDEX IF NOT EXISTS idx_games_user    ON games(user_id);
CREATE INDEX IF NOT EXISTS idx_words_diff    ON words(difficulte);

-- ============================================================
-- SEED DATA — Mots français par difficulté
-- ============================================================

-- Facile (5-6 lettres)
INSERT INTO words (word, longueur, difficulte) VALUES
('ARBRE', 5, 'facile'), ('BLANC', 5, 'facile'), ('CHIEN', 5, 'facile'),
('FLEUR', 5, 'facile'), ('MONDE', 5, 'facile'), ('ROUGE', 5, 'facile'),
('AVION', 5, 'facile'), ('BOIRE', 5, 'facile'), ('CRABE', 5, 'facile'),
('DROIT', 5, 'facile'), ('ENFIN', 5, 'facile'), ('FROID', 5, 'facile'),
('GRAND', 5, 'facile'), ('HERBE', 5, 'facile'), ('IMAGE', 5, 'facile'),
('JAUNE', 5, 'facile'), ('LIVRE', 5, 'facile'), ('MAGIE', 5, 'facile'),
('NAGER', 5, 'facile'), ('OCEAN', 5, 'facile'), ('PLUIE', 5, 'facile'),
('QUART', 5, 'facile'), ('RICHE', 5, 'facile'), ('SABLE', 5, 'facile'),
('TABLE', 5, 'facile'), ('USINE', 5, 'facile'), ('VERRE', 5, 'facile'),
('FEMME', 5, 'facile'), ('FORCE', 5, 'facile'), ('GLACE', 5, 'facile'),
('CLOWN', 5, 'facile'), ('ADIEU', 5, 'facile'), ('BELLE', 5, 'facile'),
('JARDIN', 6, 'facile'), ('MAISON', 6, 'facile'), ('SOLEIL', 6, 'facile'),
('POMME',  5, 'facile'), ('CLEF',  4, 'facile'), ('NUIT',  4, 'facile'),
('LUNDI',  5, 'facile'), ('JEUDI', 5, 'facile'), ('MARDI', 5, 'facile');

-- Moyen (7-8 lettres)
INSERT INTO words (word, longueur, difficulte) VALUES
('BONJOUR',  7, 'moyen'), ('CHANSON',  7, 'moyen'), ('DEMANDE',  7, 'moyen'),
('FENETRE',  7, 'moyen'), ('GRANDIR',  7, 'moyen'), ('HORIZON',  7, 'moyen'),
('JOURNEE',  7, 'moyen'), ('LUMIERE',  7, 'moyen'), ('NOURRIR',  7, 'moyen'),
('PARFAIT',  7, 'moyen'), ('REJOUER',  7, 'moyen'), ('SILENCE',  7, 'moyen'),
('TABLEAU',  7, 'moyen'), ('UNIVERS',  7, 'moyen'), ('VACCIN',   6, 'moyen'),
('MONTAGNE', 8, 'moyen'), ('PARTAGER', 8, 'moyen'), ('QUARTIER', 8, 'moyen'),
('SOURIANT', 8, 'moyen'), ('TROPICAL', 8, 'moyen'), ('VICTOIRE', 8, 'moyen'),
('ECLIPSER', 8, 'moyen'), ('FANTOME',  7, 'moyen'), ('GLORIEUX', 8, 'moyen'),
('HEUREUX',  7, 'moyen'), ('MAGIQUE',  7, 'moyen'), ('OBLIQUE',  7, 'moyen'),
('PHYSIQUE', 8, 'moyen'), ('RADIEUX',  7, 'moyen'), ('SUBLIME',  7, 'moyen');

-- Difficile (9-10 lettres)
INSERT INTO words (word, longueur, difficulte) VALUES
('AVENTURER',   9,  'difficile'), ('CARACTERE',   9,  'difficile'),
('ELABORER',    8,  'difficile'), ('FRANCHISE',   9,  'difficile'),
('GENEREUX',    8,  'difficile'), ('HISTORIQUE',  10, 'difficile'),
('INNOVATEUR',  10, 'difficile'), ('JUDICIAIRE',  10, 'difficile'),
('KILOMETRAGE', 11, 'difficile'), ('LOGIQUEMENT', 11, 'difficile'),
('MOUVEMENTS',  10, 'difficile'), ('NUMERIQUE',   9,  'difficile'),
('OBSERVABLE',  10, 'difficile'), ('PATRIOTIQUE', 11, 'difficile'),
('QUATUORZIEME',12, 'difficile'), ('REVELATEUR',  10, 'difficile'),
('SATISFACTION', 12,'difficile'), ('TECHNIQUES',  10, 'difficile'),
('URBANISME',   9,  'difficile'), ('VOLONTAIRE',  10, 'difficile');
