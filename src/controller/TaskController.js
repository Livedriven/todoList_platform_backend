export default class TaskController {
    #service;

    constructor(service) {
        this.#service = service;
    }

    async findAll(req, res) {
        const { userId } = req.query;

        const result = await this.#service.findAll(userId);

        return res.status(200).json(result);
    }

    async findById(req, res) {
        const { id } = req.params;

        const resutl = await this.#service.findById(Number(id));

        return res.status(200).json(resutl);
    }

    async create(req, res) {
        const result = await this.#service.create(req.body);

        return res.status(200).json(result);
    }

    async update(req, res) {
        const { id } = req.body;

        const result = await this.#service.update(id, req.body);

        return res.status(200).json(result);
    }

    async pacth(req, res) {
        const { id } = req.body;

        const result = await this.#service.update(id, req.body);

        return res.status(200).json(result);
    }

    async delete(req, res) {
        const { id } = req.body;

        const result = await this.#service.delete(id, req.body);

        return res.status(200).json(result);
    }
}
