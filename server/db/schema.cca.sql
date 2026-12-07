-- CareerCompass application tables (CCA edition). Runs after schema.sql.
USE careercompass_db;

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
