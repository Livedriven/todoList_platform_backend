-- =====================================================
-- PROCEDURES - TO-DO LIST (versão 3) - MySQL 8.0+
-- Tabelas: users, categories, tasks
-- Execute DEPOIS do modelo físico
-- =====================================================

USE todo_list;

DELIMITER $$

-- ===================== USERS =====================

DROP PROCEDURE IF EXISTS sp_usuarios_inserir$$
CREATE PROCEDURE sp_usuarios_inserir(
    IN  p_nome        VARCHAR(200),
    IN  p_email       VARCHAR(255),
    IN  p_senha_hash  VARCHAR(255),
    OUT p_id          INT
)
BEGIN
    IF p_email IS NULL OR TRIM(p_email) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O e-mail é obrigatório.';
    END IF;

    INSERT INTO users (name, email, password_hash)
    VALUES (p_nome, TRIM(p_email), p_senha_hash);

    SET p_id = LAST_INSERT_ID();
END$$

DROP PROCEDURE IF EXISTS sp_usuarios_atualizar$$
CREATE PROCEDURE sp_usuarios_atualizar(
    IN p_id          INT,
    IN p_nome        VARCHAR(200),
    IN p_email       VARCHAR(255),
    IN p_senha_hash  VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Usuário não encontrado.';
    END IF;

    IF p_email IS NULL OR TRIM(p_email) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O e-mail é obrigatório.';
    END IF;

    UPDATE users
       SET name          = p_nome,
           email         = TRIM(p_email),
           password_hash = p_senha_hash
     WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_usuarios_deletar$$
CREATE PROCEDURE sp_usuarios_deletar(
    IN p_id INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Usuário não encontrado.';
    END IF;

    DELETE FROM users WHERE id = p_id;
END$$

-- ===================== CATEGORIES =====================

DROP PROCEDURE IF EXISTS sp_categorias_inserir$$
CREATE PROCEDURE sp_categorias_inserir(
    IN  p_usuario_id  INT,
    IN  p_nome        VARCHAR(150),
    OUT p_id          INT
)
BEGIN
    IF p_usuario_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM users WHERE id = p_usuario_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Usuário não encontrado.';
    END IF;

    IF p_nome IS NULL OR TRIM(p_nome) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O nome da categoria é obrigatório.';
    END IF;

    INSERT INTO categories (user_id, name)
    VALUES (p_usuario_id, TRIM(p_nome));

    SET p_id = LAST_INSERT_ID();
END$$

DROP PROCEDURE IF EXISTS sp_categorias_atualizar$$
CREATE PROCEDURE sp_categorias_atualizar(
    IN p_id          INT,
    IN p_usuario_id  INT,
    IN p_nome        VARCHAR(150)
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories
                    WHERE id = p_id AND user_id = p_usuario_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Categoria não encontrada.';
    END IF;

    IF p_nome IS NULL OR TRIM(p_nome) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O nome da categoria é obrigatório.';
    END IF;

    UPDATE categories
       SET name = TRIM(p_nome)
     WHERE id = p_id AND user_id = p_usuario_id;
END$$

DROP PROCEDURE IF EXISTS sp_categorias_deletar$$
CREATE PROCEDURE sp_categorias_deletar(
    IN p_id          INT,
    IN p_usuario_id  INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM categories
                    WHERE id = p_id AND user_id = p_usuario_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Categoria não encontrada.';
    END IF;

    DELETE FROM categories WHERE id = p_id AND user_id = p_usuario_id;
END$$

-- ===================== TASKS =====================

DROP PROCEDURE IF EXISTS sp_tarefas_inserir$$
CREATE PROCEDURE sp_tarefas_inserir(
    IN  p_usuario_id    INT,
    IN  p_categoria_id  INT,            -- pode ser NULL
    IN  p_titulo        VARCHAR(200),
    IN  p_conteudo      TEXT,
    IN  p_prioridade    VARCHAR(20),    -- NULL = 'low'
    IN  p_status        VARCHAR(20),    -- NULL = 'pending'
    OUT p_id            INT
)
BEGIN
    DECLARE v_prioridade VARCHAR(20);
    DECLARE v_status     VARCHAR(20);

    SET v_prioridade = COALESCE(p_prioridade, 'low');
    SET v_status     = COALESCE(p_status, 'pending');

    IF p_titulo IS NULL OR TRIM(p_titulo) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O título é obrigatório.';
    END IF;

    IF p_usuario_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM users WHERE id = p_usuario_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Usuário não encontrado.';
    END IF;

    IF p_categoria_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM categories
                        WHERE id = p_categoria_id AND user_id = p_usuario_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Categoria não encontrada para este usuário.';
    END IF;

    IF v_prioridade NOT IN ('low', 'medium', 'high') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Prioridade inválida. Use: low, medium ou high.';
    END IF;

    IF v_status NOT IN ('pending', 'in_progress', 'completed') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Status inválido. Use: pending, in_progress ou completed.';
    END IF;

    INSERT INTO tasks (user_id, category_id, title, content, priority, status)
    VALUES (p_usuario_id, p_categoria_id, TRIM(p_titulo), p_conteudo, v_prioridade, v_status);

    SET p_id = LAST_INSERT_ID();
END$$

DROP PROCEDURE IF EXISTS sp_tarefas_atualizar$$
CREATE PROCEDURE sp_tarefas_atualizar(
    IN p_id            INT,
    IN p_categoria_id  INT,            -- NULL remove a categoria
    IN p_titulo        VARCHAR(200),
    IN p_conteudo      TEXT,
    IN p_prioridade    VARCHAR(20),
    IN p_status        VARCHAR(20)
)
BEGIN
    DECLARE v_usuario_id INT;

    SELECT user_id INTO v_usuario_id FROM tasks WHERE id = p_id;

    IF v_usuario_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tarefa não encontrada.';
    END IF;

    IF p_titulo IS NULL OR TRIM(p_titulo) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O título é obrigatório.';
    END IF;

    IF p_categoria_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM categories
                        WHERE id = p_categoria_id AND user_id = v_usuario_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Categoria não encontrada para este usuário.';
    END IF;

    IF p_prioridade IS NULL OR p_prioridade NOT IN ('low', 'medium', 'high') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Prioridade inválida. Use: low, medium ou high.';
    END IF;

    IF p_status IS NULL OR p_status NOT IN ('pending', 'in_progress', 'completed') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Status inválido. Use: pending, in_progress ou completed.';
    END IF;

    UPDATE tasks
       SET category_id = p_categoria_id,
           title       = TRIM(p_titulo),
           content     = p_conteudo,
           priority    = p_prioridade,
           status      = p_status
     WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_tarefas_deletar$$
CREATE PROCEDURE sp_tarefas_deletar(
    IN p_id INT
)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tasks WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tarefa não encontrada.';
    END IF;

    DELETE FROM tasks WHERE id = p_id;
END$$

DELIMITER ;