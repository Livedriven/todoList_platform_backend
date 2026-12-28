-- =====================================================
-- PHYSICAL MODEL - TO-DO LIST (VERSION 3)
-- DBMS: MySQL 8.0+ (InnoDB)
-- Feature: Categories belong to a user
-- =====================================================

-- If the previous version already exists, drop it first
-- WARNING: THIS WILL DELETE ALL DATA
-- DROP DATABASE IF EXISTS todo_list;

CREATE DATABASE IF NOT EXISTS todo_list
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE todo_list;

-- -----------------------------------------------------
-- Table: users
-- -----------------------------------------------------
CREATE TABLE users (
    id          INT           NOT NULL AUTO_INCREMENT,
    name        VARCHAR(200),
    email       VARCHAR(255)  NOT NULL,
    password_hash VARCHAR(255),

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: categories
-- Relationship: 1 user -> N categories
-- Each user has their own categories.
-- The same name can exist for different users,
-- but cannot be repeated within the same user.
-- -----------------------------------------------------
CREATE TABLE categories (
    id          INT           NOT NULL AUTO_INCREMENT,
    user_id     INT           NOT NULL,
    name        VARCHAR(150)  NOT NULL,
    created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uq_categories_user_name UNIQUE (user_id, name),
    CONSTRAINT fk_categories_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: tasks
-- Relationships:
--   1 user     -> N tasks (required)
--   1 category -> N tasks (optional)
-- -----------------------------------------------------
CREATE TABLE tasks (
    id           INT           NOT NULL AUTO_INCREMENT,
    user_id      INT           NOT NULL,
    category_id  INT           NULL,
    title        VARCHAR(200)  NOT NULL,
    content      TEXT,
    priority     ENUM('low', 'medium', 'high')
                                NOT NULL DEFAULT 'low',
    status       ENUM('pending', 'in_progress', 'completed')
                                NOT NULL DEFAULT 'pending',
    created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_tasks PRIMARY KEY (id),
    CONSTRAINT fk_tasks_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_tasks_category
        FOREIGN KEY (category_id) REFERENCES categories (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE INDEX idx_tasks_user
    ON tasks (user_id);

CREATE INDEX idx_tasks_category
    ON tasks (category_id);

CREATE INDEX idx_tasks_user_status
    ON tasks (user_id, status);

-- -----------------------------------------------------
-- Table: audit
-- user_id becomes NULL if the user is deleted
-- (the audit log is preserved)
-- -----------------------------------------------------
CREATE TABLE audit (
    id              INT           NOT NULL AUTO_INCREMENT,
    table_name      VARCHAR(50),
    record_id       INT,
    user_id         INT           NULL,
    action          VARCHAR(100),
    created_at      DATETIME      DEFAULT CURRENT_TIMESTAMP,
    old_data        JSON,
    new_data        JSON,

    CONSTRAINT pk_audit PRIMARY KEY (id),
    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE TABLE revoked_tokens (
    jti CHAR(36) PRIMARY KEY,
    expires_at DATETIME NOT NULL
) ENGINE = InnoDB;

CREATE INDEX idx_audit_table_record
    ON audit (table_name, record_id);

CREATE INDEX idx_audit_user
    ON audit (user_id);

CREATE INDEX idx_audit_created_at
    ON audit (created_at);
