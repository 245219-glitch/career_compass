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
