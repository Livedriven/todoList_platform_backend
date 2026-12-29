import { describe, it } from "node:test";
import assert from "node:assert/strict";
import CategoryModel from "../../../src/model/CategoryModel.js";
import Category from "../../../src/domain/entities/Category.js";
import { createPoolMock } from "../../test.js";

const row = { id: 1, user_id: 10, name: "Estudos", created_at: "2026-01-01" };
const dbErr = new Error("DB error");

describe("CategoryModel", () => {
    it("findAll: retorna lista de Category", async () => {
        const result = await new CategoryModel(createPoolMock({ rows: [row] }).pool).findAll(10);
        assert.equal(result.length, 1);
        assert.ok(result[0] instanceof Category);
    });
    it("findAll: propaga erro", () =>
        assert.rejects(() => new CategoryModel({ execute: async () => { throw dbErr; } }).findAll(10), dbErr));

    it("findById: retorna Category", async () => {
        const result = await new CategoryModel(createPoolMock({ rows: [row] }).pool).findById(1);
        assert.ok(result instanceof Category);
        assert.equal(result.getId(), 1);
    });
    it("findById: retorna null quando não existe", async () => {
        assert.equal(await new CategoryModel(createPoolMock({ rows: [] }).pool).findById(99), null);
    });

    it("insert: insere e libera conexão", async () => {
        const { pool, state } = createPoolMock({ rows: [row] });
        const result = await new CategoryModel(pool).insert({ userId: 10, category: "Estudos" });
        assert.ok(result instanceof Category);
        assert.equal(state.released, true);
    });
    it("insert: propaga erro e libera conexão", async () => {
        const { pool, state } = createPoolMock({ error: dbErr });
        await assert.rejects(() => new CategoryModel(pool).insert({ userId: 10, category: "Estudos" }), dbErr);
        assert.equal(state.released, true);
    });

    it("update: atualiza e retorna Category", async () => {
        const { pool } = createPoolMock({ rows: [{ ...row, name: "Trabalho" }] });
        const result = await new CategoryModel(pool).update(1, { userId: 10, category: "Trabalho" });
        assert.equal(result.getCategory(), "Trabalho");
    });
    it("update: propaga erro", () =>
        assert.rejects(() => new CategoryModel(createPoolMock({ error: dbErr }).pool).update(1, { userId: 10, category: "X" }), dbErr));

    it("delete: deleta e retorna Category", async () => {
        const result = await new CategoryModel(createPoolMock({ rows: [row] }).pool).delete(1, 10);
        assert.equal(result.getId(), 1);
    });
    it("delete: propaga erro", () =>
        assert.rejects(() => new CategoryModel(createPoolMock({ rows: [row], error: dbErr }).pool).delete(1, 10), dbErr));
});
