-- Init script for SureChigai MySQL schema
CREATE DATABASE IF NOT EXISTS surechigai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE surechigai;

-- USERS table
CREATE TABLE IF NOT EXISTS users (
  uuid CHAR(36) NOT NULL,
  short_uuid CHAR(6) NOT NULL,
  provider VARCHAR(32) DEFAULT NULL,
  provider_id VARCHAR(191) DEFAULT NULL,
  PRIMARY KEY (uuid),
  UNIQUE KEY ux_users_short_uuid (short_uuid),
  UNIQUE KEY ux_users_provider_id (provider, provider_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- USERDATA table (1:1 with users)
CREATE TABLE IF NOT EXISTS userdata (
  uuid CHAR(36) NOT NULL,
  user_uuid CHAR(36) NOT NULL,
  username VARCHAR(191) NOT NULL,
  x VARCHAR(1024) DEFAULT NULL,
  github VARCHAR(191) DEFAULT NULL,
  email VARCHAR(191) DEFAULT NULL,
  PRIMARY KEY (uuid),
  UNIQUE KEY ux_userdata_user_uuid (user_uuid),
  CONSTRAINT fk_userdata_user FOREIGN KEY (user_uuid) REFERENCES users(uuid) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MESSAGES table (many messages per user)
CREATE TABLE IF NOT EXISTS messages (
  uuid CHAR(36) NOT NULL,
  user_uuid CHAR(36) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (uuid),
  KEY idx_messages_user_uuid (user_uuid),
  CONSTRAINT fk_messages_user FOREIGN KEY (user_uuid) REFERENCES users(uuid) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- sample data (optional)
-- INSERT INTO users (uuid, short_uuid) VALUES ('11111111-1111-1111-1111-111111111111','abc123');
-- INSERT INTO userdata (uuid, user_uuid, username, x, github, email) VALUES ('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','alice','foo','alice-gh','alice@example.com');
-- INSERT INTO messages (uuid, user_uuid, message) VALUES ('33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111','Hello world');
