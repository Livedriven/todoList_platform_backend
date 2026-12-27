
import User from "../domain/entities/User.js";

export default class UserModel {
    #pool;

    constructor(pool) {
        this.#pool = pool;
    }

    async findById(id, connection = this.#pool) {
        const [rows] = await connection.execute(
            'SELECT id, name, email FROM users WHERE id = ?',
            [id]
        );

        const row = rows[0];

        if (!row) return null;

        return new User({
            id: row.id,
            name: row.name,
            email: row.email
        });
    }

    async findByEmailForAuthentication(email, connection = this.#pool) {
        const [rows] = await connection.execute(
            'SELECT id, name, email, password_hash FROM users WHERE email = ?',
            [email]
        );

        const row = rows[0];

        if (!row) return null;

        return {
            id: row.id,
            name: row.name,
            email: row.email,
            passwordHash: row.password_hash
        };
    }

    async findByEmail(email, connection = this.#pool) {
        const [rows] = await connection.execute(
            'SELECT id, name, email FROM users WHERE email = ?',
            [email]
        );

        const row = rows[0];

        if (!row) return null;

        return new User({
            id: row.id,
            name: row.name,
            email: row.email
        });
    }

    async insert(data) {
        const { name, email, passwordHash } = data;
        const connection = await this.#pool.getConnection();

        try {
            await connection.execute(
                'CALL sp_usuarios_inserir(?, ?, ?, @user_id)',
                [name, email, passwordHash]
            );

            const [[{ id }]] = await connection.query(
                'SELECT @user_id AS id'
            );

            return await this.findById(id, connection);
        } finally {
            connection.release();
        }
    }

    async update(data) {
        const { id, name, email } = data;

        await this.#pool.execute(
            'UPDATE users SET name = ?, email = ? WHERE id = ?',
            [name, email, id]
        );

        return this.findById(id);
    }

    async updatePassword(data) {
        const { id, name, email, passwordHash } = data;

        if (typeof passwordHash !== 'string' || passwordHash.trim() === '') {
            throw new Error('passwordHash é obrigatório.');
        }

        await this.#pool.execute(
            'CALL sp_usuarios_atualizar(?, ?, ?, ?)',
            [id, name, email, passwordHash]
        );

        return await this.findById(id);
    }

    async delete(id) {
        const user = await this.findById(id);

        await this.#pool.execute(
            'CALL sp_usuarios_deletar(?)',
            [id]
        );

        return user;
    }
}
