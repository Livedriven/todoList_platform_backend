export default class TaskController {
    #service;

    constructor(service) {
        this.#service = service;
    }

    async findAll(req, res) {
        const userId = req.userId; 

        const result = await this.#service.findAll(userId);

        return res.status(200).json(result);
    }

    async findById(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.findById(id, userId);

        return res.status(200).json(result);
    }

    async create(req, res) {
        const userId = req.userId;

        const result = await this.#service.create(req.body, userId);

        return res.status(201).json(result);
    }

    async update(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.update(id, userId, req.body);

        return res.status(200).json(result);
    }

    async patch(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.update(id, userId, req.body);

        return res.status(200).json(result);
    }

    async delete(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.delete(id, userId);

        return res.status(200).json(result);
    }
}
