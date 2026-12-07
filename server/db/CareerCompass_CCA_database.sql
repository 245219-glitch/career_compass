-- CareerCompass CCA edition: careercompass_db (tables, career catalog, quiz bank, demo accounts Coco + student) + folio_studio_db (portfolio maker)
-- Import in phpMyAdmin: start Apache + MySQL in XAMPP, open http://localhost/phpmyadmin, click "Import", choose this file, press Go.
-- (The server also creates all of this by itself on first start, so importing is optional.)
SET NAMES utf8mb4;

-- CareerCompass database (the server also runs this file automatically on start).
CREATE DATABASE IF NOT EXISTS careercompass_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE careercompass_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(200) NOT NULL,            -- scrypt salt:hash, never the password
  username VARCHAR(30) NULL UNIQUE,
  email_verified TINYINT NOT NULL DEFAULT 0,
  role VARCHAR(10) NOT NULL DEFAULT 'user',       -- user | admin
  auth_provider VARCHAR(20) NULL,                 -- github | google | NULL (password)
  is_active TINYINT NOT NULL DEFAULT 1,           -- admins can disable an account
  last_login DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,            -- sha256 of the cookie token
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_tokens (          -- email verification and password reset links
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(10) NOT NULL,                      -- verify | reset
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_log (         -- audit trail (sign-ups, logins, admin actions)
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(40) NOT NULL,
  detail VARCHAR(250) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- CareerCompass application tables (CCA edition). Runs after schema.sql.

CREATE TABLE IF NOT EXISTS cc_user_state (        -- each user's CareerCompass data (skills, target, quiz scores, projects, portfolio maker) as JSON
  user_id INT PRIMARY KEY,
  state LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cc_careers (           -- career catalog, managed by administrators
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  icon VARCHAR(12) NOT NULL DEFAULT '⭐',
  skills TEXT NOT NULL,                           -- JSON array of required skills
  salary_pkr VARCHAR(60) NOT NULL DEFAULT '[80,180,350]',   -- JSON [junior, mid, senior] in PKR thousands / month
  salary_usd VARCHAR(60) NOT NULL DEFAULT '[45,85,130]',    -- JSON [junior, mid, senior] in USD thousands / year
  demand_pk TINYINT NOT NULL DEFAULT 50,
  demand_global TINYINT NOT NULL DEFAULT 50,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cc_questions (         -- skill quiz bank, managed by administrators
  id INT AUTO_INCREMENT PRIMARY KEY,
  skill VARCHAR(60) NOT NULL,
  question VARCHAR(300) NOT NULL,
  options TEXT NOT NULL,                          -- JSON array of answer options
  answer TINYINT NOT NULL,                        -- index of the correct option
  INDEX idx_skill (skill)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cc_mentor_requests (   -- "Request mentorship" clicks from the Community page
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  mentor VARCHAR(80) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'pending',  -- pending | approved | declined
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_mentor (user_id, mentor),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- ---- Career catalog (seed data) ----
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Frontend Developer', '🖥️', '["HTML","CSS","JavaScript","React","Git","TypeScript","Testing"]', '[80,180,350]', '[45,85,130]', 88, 82);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Backend Developer', '⚙️', '["Node.js","SQL","REST APIs","Git","Docker","MongoDB","Testing"]', '[90,200,400]', '[55,95,145]', 80, 85);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Full Stack Developer', '🧩', '["JavaScript","React","Node.js","SQL","MongoDB","Git","REST APIs","Docker"]', '[95,220,420]', '[55,100,150]', 92, 88);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Data Scientist', '📊', '["Python","SQL","Statistics","Pandas","Machine Learning","Data Visualization"]', '[110,250,480]', '[65,115,170]', 70, 90);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('ML Engineer', '🤖', '["Python","Machine Learning","Deep Learning","Statistics","Docker","Git"]', '[130,300,550]', '[75,130,190]', 62, 92);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('DevOps Engineer', '🚀', '["Linux","Docker","CI/CD","Git","AWS","Kubernetes","Python"]', '[110,260,480]', '[65,115,165]', 68, 84);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Mobile Developer', '📱', '["JavaScript","React Native","Flutter","Git","REST APIs","Testing"]', '[85,190,360]', '[50,90,135]', 75, 72);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('UI/UX Designer', '🎨', '["Figma","User Research","Wireframing","CSS","Prototyping"]', '[70,150,300]', '[40,75,115]', 66, 70);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('QA Engineer', '🧪', '["Testing","Selenium","JavaScript","SQL","Git","CI/CD"]', '[70,150,280]', '[40,70,105]', 58, 64);
INSERT IGNORE INTO cc_careers (name, icon, skills, salary_pkr, salary_usd, demand_pk, demand_global) VALUES ('Cybersecurity Analyst', '🛡️', '["Linux","Networking","Python","Security Fundamentals","SQL"]', '[100,230,440]', '[60,105,160]', 55, 86);

-- ---- Quiz questions (seed data) ----
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('JavaScript', 'Which keyword declares a block-scoped variable?', '["var","let","def","dim"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('JavaScript', 'What does [1,2,3].map(x => x * 2) return?', '["[1,2,3]","[2,4,6]","6","undefined"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('JavaScript', 'Which method converts JSON text to an object?', '["JSON.parse","JSON.stringify","JSON.object","JSON.load"]', 0);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('React', 'Which hook stores component state?', '["useEffect","useState","useRef","useMemo"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('React', 'What must list items have for stable rendering?', '["id","key","ref","name"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('React', 'Props are...', '["Mutable by the child","Read-only inputs","Global state","CSS classes"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Python', 'Which structure is immutable?', '["list","dict","tuple","set"]', 2);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Python', 'What does len("abc") return?', '["2","3","4","error"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Python', 'Which keyword defines a function?', '["func","def","function","lambda only"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('SQL', 'Which clause filters rows?', '["ORDER BY","GROUP BY","WHERE","LIMIT"]', 2);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('SQL', 'Which JOIN returns only matching rows?', '["LEFT","INNER","FULL","CROSS"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('SQL', 'Which function counts rows?', '["SUM","COUNT","TOTAL","ROWS"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Git', 'Which command creates a new branch and switches to it?', '["git branch -d","git checkout -b","git merge","git stash"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Git', 'Which command uploads commits to a remote?', '["git pull","git fetch","git push","git clone"]', 2);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('Git', 'What does git status show?', '["Remote URL","Working tree state","Commit history","Tags"]', 1);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('CSS', 'Which property makes a flex container?', '["display: flex","position: flex","float: flex","flex: container"]', 0);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('CSS', 'Which unit is relative to the root font size?', '["px","em","rem","pt"]', 2);
INSERT INTO cc_questions (skill, question, options, answer) VALUES ('CSS', 'Which selector targets an id?', '[".box","#box","*box","&box"]', 1);

-- ---- Demo accounts (change or delete before real use) ----
-- Administrator: Coco   coco@example.com     Coco@12345
-- Student:       Demo   student@example.com  Student@12345
INSERT IGNORE INTO users (name, email, password_hash, username, email_verified, role) VALUES ('Coco', 'coco@example.com', '93cc166f90c2a543891b73e41e144e6a:3b8df6dc605a9f1514d303ceebad2f5f28eb59d3eb91cf07496137f26af8456640b0fbcd77794e6efa60ca0a38dfb116fa268fe5d4e3289b5a14d1e52a9176e1', 'coco', 1, 'admin');
INSERT IGNORE INTO users (name, email, password_hash, username, email_verified, role) VALUES ('Demo Student', 'student@example.com', 'b62705564e5ad38af276b9376694b5ad:eee36c8c2a1e649a33ab99abccd284eb5f482c9574ada3d79532493ed3d82dbba26e27eb4188a385d0971ab6572d33e9b44fdfb1c8e74f996ba4a6cd484f3c86', 'demo_student', 1, 'user');
INSERT IGNORE INTO cc_user_state (user_id, state) SELECT id, '{"skills":["HTML","CSS","JavaScript","React","Git"],"target":"Frontend Developer","quiz":{"JavaScript":1,"React":0.67},"github":null,"history":[],"maker":null,"projects":[{"name":"Portfolio Website","desc":"Responsive personal site built with React, deployed with Docker and documented in a README with screenshots.","score":57},{"name":"Task Tracker","desc":"Task app with login (JWT auth), tests with Jest and a REST API.","score":71}]}' FROM users WHERE email = 'student@example.com';

-- ================= Folio Studio database =================
-- Folio Studio: multi-user portfolio generator (MySQL / MariaDB, phpMyAdmin Import)
-- Unique database name so it never clashes with your other projects.
CREATE DATABASE IF NOT EXISTS `folio_studio_db` CHARACTER SET utf8mb4;
USE `folio_studio_db`;

CREATE TABLE IF NOT EXISTS `portfolios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(80) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `tagline` VARCHAR(255),
  `about` TEXT NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(40),
  `location` VARCHAR(120),
  `github` VARCHAR(255),
  `linkedin` VARCHAR(255),
  `image` VARCHAR(255),
  `template` VARCHAR(20) NOT NULL DEFAULT 'sketch',
  `pin_hash` VARCHAR(200) NOT NULL,
  `views` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `skills` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `name` VARCHAR(80) NOT NULL, `level` TINYINT UNSIGNED NOT NULL DEFAULT 80, `category` VARCHAR(60),
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `education` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `degree` VARCHAR(150) NOT NULL, `institute` VARCHAR(150) NOT NULL, `period` VARCHAR(60), `details` TEXT,
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `experience` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `role` VARCHAR(150) NOT NULL, `company` VARCHAR(150) NOT NULL, `period` VARCHAR(60), `details` TEXT,
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL, `description` TEXT NOT NULL, `tech` VARCHAR(255), `link` VARCHAR(255),
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `posts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL, `content` TEXT, `link` VARCHAR(255),
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY, `portfolio_id` INT NOT NULL,
  `name` VARCHAR(100) NOT NULL, `email` VARCHAR(150) NOT NULL, `message` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`portfolio_id`) REFERENCES `portfolios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
