
export default class Category {
    #id;
    #userId;
    #category;
    #createdAt;
    #tasks;

    constructor(id, userId, category,createdAt) {
        this.#id = id;
        this.#userId = userId;
        this.#category = category;
        this.#createdAt = createdAt;
        this.#tasks = [];
    }

    getId() {
        return this.#id;
    }

    getUserId() {
        return this.#userId;
    }

    getCategory() {
        return this.#category;
    }

    getCreatedAt() {
        return this.#createdAt;
    }

    addTask(task) {
        this.#tasks = [...this.#tasks, task];
        return task;
    }

    takeOutTask(task) {
        if (!this.#tasks.includes(task)) {
            throw new Error("Tarefa não encontrada")
        }
    }
}