export default class HealthController {
    #pool;

    constructor(pool) {
        this.#pool = pool;
    }

    async check(req, res) {
        try {
            await this.#pool.execute('SELECT 1');

            return res.status(200).json({
                status: 'healthy',
                database: 'connected'
            });

        } catch (error) {
            console.error('Erro ao verificar banco de dados:', error);

            return res.status(503).json({
                status: 'unhealthy',
                database: 'disconnected'
            });
        }
    }
}