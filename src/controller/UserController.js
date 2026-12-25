export default class UserController {
    #service;

    constructor(service) {
        this.#service = service;
    }

    async findMe(req, res) {
        const {id} = req.params.id

        const result = await this.#service.findById(id);

        return res.status(200).json(result);
    }

    async updateMe(req, res) {
        const { id } = req.body;

        const result = await this.#service.update(id, req.body);

        return res.status(200).json(result)
    }
}