export default class UserController {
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

    async findMe(req, res) {
        const userId = req.userId;
        const result = await this.#service.findMe(userId);

        return res.status(200).json(this.#toResponse(result));
    }

    async updateMe(req, res) {
        const userId = req.userId;
        const result = await this.#service.updateMe(userId, req.body);

        return res.status(200).json(this.#toResponse(result));
    }

    async deleteMe(req, res) {
        const userId = req.userId;
        const result = await this.#service.deleteMe(userId, req.token);

        return res.status(200).json(this.#toResponse(result));
    }
}