import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../../../src/domain/errors/AppError.js";

describe("AppError", () => {
    it("cria erro com valores informados", () => {
        const err = new AppError("Não encontrado", 404, "NOT_FOUND");
        assert.ok(err instanceof Error && err instanceof AppError);
        assert.equal(err.name, "AppError");
        assert.equal(err.message, "Não encontrado");
        assert.equal(err.statusCode, 404);
        assert.equal(err.code, "NOT_FOUND");
    });

    it("usa statusCode e code padrão", () => {
        const err = new AppError("Erro genérico");
        assert.equal(err.statusCode, 400);
        assert.equal(err.code, "APP_ERROR");
    });
});
