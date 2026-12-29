import { describe, it } from "node:test";
import assert from "node:assert/strict";
import CategoryService from "../../../src/service/CategoryService.js";
import Category from "../../../src/domain/entities/Category.js";
import { assertRejectsAppError } from "../../test.js";

const makeCategory = (overrides = {}) =>
    new Category({ id: 1, userId: 10, category: "Estudos", createdAt: "2026-01-01", ...overrides });

describe("CategoryService", () => {
    it("findAll: lista categorias do usuário", async () => {
        const list = [makeCategory()];
        const result = await new CategoryService({ findAll: async () => list }).findAll(10);
        assert.deepEqual(result, list);
    });
    it("findAll: falha com userId inválido", () => {
        return assertRejectsAppError(() => new CategoryService({}).findAll(0), 400, "INVALID_USER_ID");
    });

    it("findById: retorna categoria do usuário", async () => {
        const cat = makeCategory();
        assert.equal(await new CategoryService({ findById: async () => cat }).findById(1, 10), cat);
    });
    it("findById: falha se for de outro usuário", () => {
        const service = new CategoryService({ findById: async () => makeCategory({ userId: 99 }) });
        return assertRejectsAppError(() => service.findById(1, 10), 404, "CATEGORY_NOT_FOUND");
    });

    it("create: cria nova categoria", async () => {
        const cat = makeCategory({ id: 2, category: "Trabalho" });
        const result = await new CategoryService({ insert: async () => cat }).create({ category: "Trabalho" }, 10);
        assert.equal(result, cat);
    });
    it("create: falha se model retornar null", () => {
        const service = new CategoryService({ insert: async () => null });
        return assertRejectsAppError(() => service.create({ category: "Trabalho" }, 10), 500, "CATEGORY_CREATE_FAILED");
    });

    it("update: atualiza categoria existente", async () => {
        const updated = makeCategory({ category: "Projetos" });
        const model = { findById: async () => makeCategory(), update: async () => updated };
        assert.equal(await new CategoryService(model).update(1, 10, { category: "Projetos" }), updated);
    });
    it("update: falha com payload vazio", () => {
        return assertRejectsAppError(() => new CategoryService({}).update(1, 10, {}), 400, "EMPTY_UPDATE_DATA");
    });

    it("delete: remove categoria existente", async () => {
        const cat = makeCategory();
        const model = { findById: async () => cat, delete: async () => cat };
        assert.equal(await new CategoryService(model).delete(1, 10), cat);
    });
    it("delete: falha se categoria não existir", () => {
        const service = new CategoryService({ findById: async () => null });
        return assertRejectsAppError(() => service.delete(1, 10), 404, "CATEGORY_NOT_FOUND");
    });
});
