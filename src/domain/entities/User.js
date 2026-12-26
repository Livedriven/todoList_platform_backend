import { AppError } from "../errors/AppError.js";

// Classe de domínio responsável por representar e validar os dados de um User em memória
export default class User {
    #id;
    #name;
    #email;

    constructor({ id, name, email }) {
        this.#id = id;
        this.setName(name);
        this.setEmail(email);
    }

    getId() {
        return this.#id;
    }

    getName() {
        return this.#name;
    }

    getEmail() {
        return this.#email;
    }

    setEmail(email) {
        if (typeof email !== "string" || email.trim() === "") {
            throw new AppError("Insira um e-mail válido!", 400, "INVALID_EMAIL");
        }

        const normalized = email.trim().toLowerCase();

        if (normalized.length > 255) {
            throw new AppError(
                "O e-mail deve ter no máximo 255 caracteres.",
                400,
                "INVALID_EMAIL"
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
            throw new AppError("Insira um e-mail válido!", 400, "INVALID_EMAIL");
        }

        this.#email = normalized;
    }

    setName(name) {
        if (typeof name !== "string" || name.trim() === "") {
            throw new AppError("Insira um nome válido!", 400, "INVALID_NAME");
        }

        const trimmed = name.trim();

        if (trimmed.length < 3) {
            throw new AppError(
                "O nome deve possuir pelo menos 3 caracteres.",
                400,
                "INVALID_NAME"
            );
        }

        if (trimmed.length > 200) {
            throw new AppError(
                "O nome deve ter no máximo 200 caracteres.",
                400,
                "INVALID_NAME"
            );
        }

        this.#name = trimmed;
    }
}