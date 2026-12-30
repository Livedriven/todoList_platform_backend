import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Category from "../../../src/domain/entities/Category.js";
import { isAppError } from "../../test.js";

const valid = { id: 1, userId: 10, category: "Estudos", createdAt: "2026-01-01" };

describe("Category", () => {
    it("constructor/getters: cria categoria válida", () => {
        const c = new Category(valid);
        assert.equal(c.getId(), 1);
        assert.equal(c.getUserId(), 10);
        assert.equal(c.getCategory(), "Estudos");
        assert.equal(c.getCreatedAt(), valid.createdAt);
    });
    it("constructor: falha com nome inválido", () => {
        assert.throws(() => new Category({ ...valid, category: "" }), isAppError(400, "INVALID_CATEGORY"));
    });

    it("setUserId: converte string numérica válida", () => {
        const c = new Category(valid);
        c.setUserId("25");
        assert.equal(c.getUserId(), 25);
    });
    it("setUserId: falha com valor inválido", () => {
        assert.throws(() => new Category(valid).setUserId(0), isAppError(400, "INVALID_USER_ID"));
    });

    it("setCategory: remove espaços extras", () => {
        const c = new Category(valid);
        c.setCategory("  Trabalho  ");
        assert.equal(c.getCategory(), "Trabalho");
    });
    it("setCategory: falha com string vazia", () => {
        assert.throws(() => new Category(valid).setCategory("   "), isAppError(400, "INVALID_CATEGORY"));
    });
});
