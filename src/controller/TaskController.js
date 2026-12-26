export default class TaskController {
    #service;

    constructor(service) {
        this.#service = service;
    }

    #toResponse(task) {
        return {
            id: task.getId(),
            userId: task.getUserId(),
            categoryId: task.getCategoryId(),
            title: task.getTitle(),
            content: task.getContent(),
            priority: task.getPriority(),
            status: task.getStatus(),
            createdAt: task.getCreatedAt(),
        };
    }


    async findAll(req, res) {
        const userId = req.userId; 
        const { categoryId } = req.query;

        const result = await this.#service.findAll(userId, { categoryId });

        return res.status(200).json(result.map((task) => this.#toResponse(task)));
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

    async patch(req, res) {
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
