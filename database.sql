-- ============================================================
-- EduPlay — Banco de Dados
-- Compatível com MariaDB 10.x / MySQL 8.x
-- ============================================================

SET NAMES utf8mb4;
SET foreign_key_checks = 0;

CREATE DATABASE IF NOT EXISTS eduplay CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE eduplay;

-- ============================================================
-- TABELAS
-- ============================================================

DROP TABLE IF EXISTS user_badges;
DROP TABLE IF EXISTS results;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS quizzes;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(180) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  role          ENUM('admin','professor','aluno') NOT NULL DEFAULT 'aluno',
  xp            INT          NOT NULL DEFAULT 0,
  level         INT          NOT NULL DEFAULT 1,
  streak        INT          NOT NULL DEFAULT 0,
  last_login    DATE         DEFAULT NULL,
  quizzes_completed INT      NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE courses (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  description   TEXT         DEFAULT NULL,
  emoji         VARCHAR(10)  NOT NULL DEFAULT '📚',
  created_by    VARCHAR(32)  DEFAULT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE quizzes (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  title         VARCHAR(150) NOT NULL,
  course_id     VARCHAR(32)  DEFAULT NULL,
  created_by    VARCHAR(32)  DEFAULT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id)  REFERENCES courses(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)   ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE questions (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  quiz_id       VARCHAR(32)  NOT NULL,
  sort_order    INT          NOT NULL DEFAULT 0,
  text          TEXT         NOT NULL,
  option_a      VARCHAR(300) NOT NULL,
  option_b      VARCHAR(300) NOT NULL,
  option_c      VARCHAR(300) NOT NULL,
  option_d      VARCHAR(300) NOT NULL,
  correct_index TINYINT      NOT NULL DEFAULT 0,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE results (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id       VARCHAR(32)  NOT NULL,
  quiz_id       VARCHAR(32)  NOT NULL,
  correct       INT          NOT NULL DEFAULT 0,
  total         INT          NOT NULL DEFAULT 0,
  xp_earned     INT          NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_badges (
  user_id       VARCHAR(32)  NOT NULL,
  badge_id      VARCHAR(40)  NOT NULL,
  earned_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- SEED DATA
-- Senhas: admin123 e 123456 (hash bcrypt cost=10)
-- ============================================================

-- ⚠️  Usuários e badges são inseridos por seed.php (que gera hashes bcrypt corretos)
-- Após importar este SQL, acesse: http://localhost/eduplay/seed.php



INSERT INTO courses (id, name, description, emoji, created_by, created_at) VALUES
('c1', 'Matemática Básica',  'Operações fundamentais, frações e geometria básica para o ensino fundamental.', '📐', 'u_admin', NOW()),
('c2', 'Língua Portuguesa',  'Gramática, interpretação de texto, ortografia e redação.',                      '📖', 'u_admin', NOW()),
('c3', 'Ciências Naturais',  'Corpo humano, ecossistemas, estados da matéria e meio ambiente.',               '🔬', 'u_admin', NOW()),
('c4', 'História do Brasil', 'Da colonização à independência, período imperial e república.',                  '🏛️', 'u_admin', NOW());

INSERT INTO quizzes (id, title, course_id, created_by, created_at) VALUES
('q1', 'Operações Básicas',          'c1', 'u_prof1', NOW()),
('q2', 'Geometria: Perímetro e Área','c1', 'u_prof1', NOW()),
('q3', 'Ortografia e Gramática',     'c2', 'u_prof2', NOW()),
('q4', 'Corpo Humano',               'c3', 'u_prof1', NOW()),
('q5', 'Brasil Colônia',             'c4', 'u_prof2', NOW());

INSERT INTO questions (id, quiz_id, sort_order, text, option_a, option_b, option_c, option_d, correct_index) VALUES
('qq1',  'q1', 0, 'Quanto é 7 × 8?',                                              '54','56','58','64', 1),
('qq2',  'q1', 1, 'Qual é o resultado de 144 ÷ 12?',                              '10','11','12','13', 2),
('qq3',  'q1', 2, 'Qual fração equivale a 0,5?',                                  '1/3','1/4','1/2','2/3', 2),
('qq4',  'q1', 3, 'Quanto é 15% de 200?',                                         '25','30','35','40', 1),
('qq5',  'q2', 0, 'Qual a área de um retângulo de 5m × 8m?',                      '30m²','35m²','40m²','45m²', 2),
('qq6',  'q2', 1, 'Qual o perímetro de um quadrado de lado 6cm?',                 '18cm','20cm','24cm','30cm', 2),
('qq7',  'q2', 2, 'A área de um triângulo é: base × altura dividido por...',      '2','3','4','5', 0),
('qq8',  'q3', 0, 'Qual palavra está corretamente escrita?',                      'corredor','coredor','corredôr','corredór', 0),
('qq9',  'q3', 1, 'Em "O menino correu rápido", a palavra "rápido" é:',          'Substantivo','Adjetivo','Advérbio','Verbo', 2),
('qq10', 'q3', 2, 'Qual é o plural correto de "cidadão"?',                        'cidadões','cidadãos','cidadans','cidadõens', 1),
('qq11', 'q3', 3, 'Na frase "Ela estuda muito", o sujeito é:',                    'muito','estuda','Ela','estuda muito', 2),
('qq12', 'q4', 0, 'Qual órgão é responsável por bombear o sangue?',               'Pulmão','Fígado','Coração','Rim', 2),
('qq13', 'q4', 1, 'Quantos ossos tem o corpo humano adulto (aproximadamente)?',   '106','206','306','406', 1),
('qq14', 'q4', 2, 'Qual sistema é responsável pela digestão?',                    'Sistema nervoso','Sistema digestório','Sistema circulatório','Sistema respiratório', 1),
('qq15', 'q4', 3, 'Onde ocorre a troca gasosa nos pulmões?',                      'Brônquios','Traqueia','Alvéolos','Pleura', 2),
('qq16', 'q5', 0, 'Em que ano Pedro Álvares Cabral chegou ao Brasil?',            '1492','1498','1500','1502', 2),
('qq17', 'q5', 1, 'O principal produto exportado no início da colonização foi:',  'Ouro','Açúcar','Café','Pau-brasil', 3),
('qq18', 'q5', 2, 'A capital do Brasil colonial até 1763 foi:',                   'Rio de Janeiro','Salvador','Recife','São Paulo', 1);

SET foreign_key_checks = 1;
