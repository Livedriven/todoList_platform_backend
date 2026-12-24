export default class RevokedTokenModel {
    #pool;

    constructor(pool) {
        this.#pool = pool;
    }

    async insert(jti, expiresAt) {
        await this.#pool.execute(
            'INSERT IGNORE INTO revoked_tokens (jti,expires_at) VALUES (?, ?)',
            [jti, expiresAt]
        );
    }

    async exists(jti) {
        const [rows] = await this.#pool.execute("SELECT 1 FROM revoked_tokens WHERE jti = ? LIMIT 1",
            [jti]
        );

        return rows.length > 0;
    }
}