import { AppError } from "../errors/AppError.js";

// Classe de domínio responsável por representar e validar os dados de uma Category em memória
export default class Category {
    #id;
    #userId;
    #category;
    #createdAt;

    constructor({ id, userId, category, createdAt }) {
        this.#id = id;
        this.setUserId(userId);
        this.setCategory(category);
        this.#createdAt = createdAt;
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

    setUserId(userId) {
        if (
            userId === undefined ||
            userId === null ||
            typeof userId === "boolean" ||
            (typeof userId === "string" && userId.trim() === "")
        ) {
            throw new AppError("ID do usuário inválido.", 400, "INVALID_USER_ID");
        }

        const parsed = Number(userId);

        if (!Number.isInteger(parsed) || parsed <= 0) {
            throw new AppError("ID do usuário inválido.", 400, "INVALID_USER_ID");
        }

        this.#userId = parsed;
    }

    setCategory(category) {
        if (typeof category !== "string" || category.trim() === "") {
            throw new AppError("Insira um nome de categoria válido!", 400, "INVALID_CATEGORY");
        }

        const trimmed = category.trim();

        if (trimmed.length > 150) {
            throw new AppError(
                "O nome da categoria deve ter no máximo 150 caracteres.",
                400,
                "INVALID_CATEGORY"
            );
        }

        this.#category = trimmed;
    }
}