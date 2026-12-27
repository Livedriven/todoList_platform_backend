export default class CategoryController {
    #service;

    #toResponse(category) {
        return {
            id: category.getId(),
            userId: category.getUserId(),
            category: category.getCategory(),
            createdAt: category.getCreatedAt(),
        };
    }

    constructor(service) {
        this.#service = service;
    }

    async findAll(req, res) {
        const userId = req.userId;

        const result = await this.#service.findAll(userId);

        return res.status(200).json(result.map((category) => this.#toResponse(category)));
    }

    async findById(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.findById(id, userId);

        return res.status(200).json(this.#toResponse(result));
    }

    async create(req, res) {
        const userId = req.userId;

        const result = await this.#service.create(req.body, userId);

        return res.status(201).json(this.#toResponse(result));
    }


    async update(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.update(id, userId, req.body);

        return res.status(200).json(this.#toResponse(result));
    }

    async delete(req, res) {
        const userId = req.userId;
        const { id } = req.params;

        const result = await this.#service.delete(id, userId);

        return res.status(200).json(this.#toResponse(result));
    }
}