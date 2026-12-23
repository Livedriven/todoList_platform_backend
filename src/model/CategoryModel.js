   import Category from "../domain/entities/Category";

export default class CategoryModel {
    #pool

    constructor(pool) {
        this.#pool = pool;
    }

    async findAll(userId, conexao = this.#pool) {

        const [rows] = conexao.execute(
            'SELECT * FROM categories WHERE user_id = ?',
            [userId]
        );

        const result = rows.map(row => new Category({
            id: row.id,
            userId: row.user_id,
            category: row.name,
            createdAt: row.created_at
        }));

        return result;

    }


    async findById(id, connection = this.#pool) {
        const [rows] = await connection.execute(
            "SELECT * FROM categories WHERE id = ?",
            [id]
        );

        if (rows.length === 0) {
            return null;
        }

        const row = rows[0];

        return new new Category({
            id: row.id,
            userId: row.user_id,
            category: row.name,
            createdAt: row.created_at
        });
    }

    async insert(data) {
        const {userId,category} = data;

        const connection = await this.#pool.getConnection();

        try {
            connection.execute('CALL sp_categorias_inserir(?,?)',
                [userId, category]
            );

            const [[{ id }]] = connection.query(
                'SELECT @categories_id AS id'
            );

            return await this.findById(id, connection);

        } finally {
            connection.release();
        }

    }

    async update(id, data) {
        const { userId, category } = data;

        await this.#pool.execute(
            "CALL sp_categorias_atualizar(?,?,?)",
            [id, userId,category]
        );

        return this.findById(id);
    }

    async delete(id , userId) {
        const task = await this.findById(id);

        await this.#pool.execute("CALL sp_categorias_deletar(?, ?)", [id, userId]);

        return task;
    }
}