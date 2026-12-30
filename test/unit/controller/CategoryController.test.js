import { describe, it } from "node:test";
import assert from "node:assert/strict";
import CategoryController from "../../../src/controller/CategoryController.js";
import Category from "../../../src/domain/entities/Category.js";
import { createRes } from "../../test.js";

const catJson = { id: 1, userId: 10, category: "Estudos", createdAt: "2026-01-01" };
const makeCat = () => new Category(catJson);
const err = new Error("falha");

describe("CategoryController", () => {
    it("findAll: retorna 200 com lista", async () => {
        const res = createRes();
        await new CategoryController({ findAll: async () => [makeCat()] }).findAll({ userId: 10 }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, [catJson]);
    });
    it("findAll: propaga erro", () =>
        assert.rejects(() => new CategoryController({ findAll: async () => { throw err; } }).findAll({ userId: 0 }, createRes()), err));

    it("findById: retorna 200 com categoria", async () => {
        const res = createRes();
        await new CategoryController({ findById: async () => makeCat() }).findById({ userId: 10, params: { id: "1" } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, catJson);
    });
    it("findById: propaga erro", () =>
        assert.rejects(() => new CategoryController({ findById: async () => { throw err; } }).findById({ userId: 10, params: { id: "99" } }, createRes()), err));

    it("create: retorna 201 com categoria criada", async () => {
        const res = createRes();
        await new CategoryController({ create: async () => makeCat() }).create({ userId: 10, body: {} }, res);
        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.body, catJson);
    });
    it("create: propaga erro", () =>
        assert.rejects(() => new CategoryController({ create: async () => { throw err; } }).create({ userId: 10, body: {} }, createRes()), err));

    it("update: retorna 200 com categoria atualizada", async () => {
        const res = createRes();
        await new CategoryController({ update: async () => makeCat() }).update({ userId: 10, params: { id: "1" }, body: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, catJson);
    });
    it("update: propaga erro", () =>
        assert.rejects(() => new CategoryController({ update: async () => { throw err; } }).update({ userId: 10, params: { id: "1" }, body: {} }, createRes()), err));

    it("delete: retorna 200 com categoria removida", async () => {
        const res = createRes();
        await new CategoryController({ delete: async () => makeCat() }).delete({ userId: 10, params: { id: "1" } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, catJson);
    });
    it("delete: propaga erro", () =>
        assert.rejects(() => new CategoryController({ delete: async () => { throw err; } }).delete({ userId: 10, params: { id: "1" } }, createRes()), err));
});
