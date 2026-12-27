import Task from "../domain/entities/Task.js";

export default class TaskModel {
    #pool;

    constructor(pool) {
        this.#pool = pool;
    }

    async findById(id, connection = this.#pool) {
        const [rows] = await connection.execute(
            "SELECT * FROM tasks WHERE id = ?",
            [id]
        );

        if (rows.length === 0) {
            return null;
        }

        const row = rows[0];

        return new Task({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            content: row.content,
            priority: row.priority,
            status: row.status,
            categoryId: row.category_id,
            createdAt: row.created_at
        });
    }

    //Função que busca todas as tardefas de um usuário dentro do banco de dados
    async findAll(userId) {
        const [rows] = await this.#pool.execute(
            "SELECT * FROM tasks WHERE user_id = ?",
            [userId]
        );
        
        const result = rows.map(row => new Task({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            content: row.content,
            priority: row.priority,
            status: row.status,
            categoryId: row.category_id,
            createdAt: row.created_at
        }));

        return result;
    }

    async findByCategoryId(userId, categoryId) {
        const [rows] = await this.#pool.execute(
            "SELECT * FROM tasks WHERE user_id = ? AND category_id = ?",
            [userId, categoryId]
        );

        return rows.map((row) => new Task({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            content: row.content,
            priority: row.priority,
            status: row.status,
            categoryId: row.category_id,
            createdAt: row.created_at,
        }));
    }

    async insert(data) {
        const { userId, categoryId, title, content, priority, status } = data;
        
        const connection = await this.#pool.getConnection();

        try {
            await connection.execute(
                "CALL sp_tarefas_inserir(?,?,?,?,?,?,@task_id)",
                [userId, categoryId, title, content, priority, status]
            );

            const [[{ id }]] = await connection.query(
                "SELECT @task_id AS id"
            );

            return await this.findById(id,connection);
        } finally {
            connection.release();
        }
    }

    async update(id, data) {
        const { categoryId, title, content, priority, status } = data;

        await this.#pool.execute(
            "CALL sp_tarefas_atualizar(?,?,?,?,?,?)",
            [id, categoryId, title, content, priority, status]
        );

        return this.findById(id);
    }   

    async delete(id) {
        const task = await this.findById(id);
        
        await this.#pool.execute("CALL sp_tarefas_deletar(?)", [id]);
        
        return task;
    }
}