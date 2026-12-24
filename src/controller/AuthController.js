

export default class AuthController {
    #service;

    constructor(service) {
        this.#service = service;
    }

    #toResponse(user) {
        return {
            id: user.getId(),
            name: user.getName(),
            email: user.getEmail(),
        };
    }

    async login(req, res) {
        const result = await this.#service.login(req.body);

        return res.status(200).json({
            token: result.token,
            user: result.user
        });
    }

    async logout(req, res) {
        await this.#service.logout(req.token);
        
        return res.status(204).end();
    }

    async register(req, res) {
        const result = await this.#service.register(req.body);

        return res.status(201).json(this.#toResponse(result));
    }
}