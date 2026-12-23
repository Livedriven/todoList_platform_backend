import { isValidTaskPriority, TaskPriority } from "../enums/TaskPriority.js";
import { isValidTaskStatus, TaskStatus } from "../enums/TaskStatus.js";
import { AppError } from "../errors/AppError.js";

// Classe de domínio responsável por representar e validar os dados de uma Task em memória
export default class Task {
    #id;
    #userId;
    #title;
    #content;
    #status;
    #priority;
    #categoryId;
    #createdAt;

    constructor({
        id,
        userId,
        title,
        content,
        priority,
        status = TaskStatus.PENDING,
        categoryId = null,
        createdAt
    }) {
        this.#id = id;
        this.#userId = userId;

        this.setTitle(title);
        this.setContent(content);
        this.setPriority(priority);
        this.setStatus(status);
        this.setCategoryId(categoryId);

        this.#createdAt = createdAt;
    }

    getCreatedAt() {
        return this.#createdAt;
    }

    getId() {
        return this.#id;
    }

    getUserId() {
        return this.#userId;
    }

    getTitle() {
        return this.#title;
    }

    getContent() {
        return this.#content;
    }

    getPriority() {
        return this.#priority;
    }

    getStatus() {
        return this.#status;
    }

    getCategoryId() {
        return this.#categoryId;
    }

    setCategoryId(categoryId) {
        if (categoryId === undefined || categoryId === null) {
            this.#categoryId = null;
            return;
        }

        const parsed = Number(categoryId);

        if (!Number.isInteger(parsed) || parsed <= 0) {
            throw new AppError("ID da categoria inválido.", 400, "INVALID_CATEGORY_ID");
        }

        this.#categoryId = parsed;
    }

    setPriority(priority) {
        if (!isValidTaskPriority(priority)) {
            throw new AppError(
                `Prioridade inválida. Valores aceitos: ${Object.values(TaskPriority).join(", ")}.`,
                400,
                "INVALID_PRIORITY"
            );
        }

        this.#priority = priority;
    }

    setTitle(title) {
        if (typeof title !== "string" || title.trim() === "") {
            throw new AppError("Insira um título válido!", 400, "INVALID_TITLE");
        }

        this.#title = title.trim();
    }

    setContent(content) {
        if (typeof content !== "string" || content.trim() === "") {
            throw new AppError("Insira um conteúdo válido!", 400, "INVALID_CONTENT");
        }

        this.#content = content.trim();
    }

    setStatus(status) {
        if (!isValidTaskStatus(status)) {
            throw new AppError(
                `Status da tarefa inválido. Valores aceitos: ${Object.values(TaskStatus).join(", ")}.`,
                400,
                "INVALID_STATUS"
            );
        }

        this.#status = status;
    }
}
