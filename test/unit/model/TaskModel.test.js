import { describe, it } from "node:test";
import assert from "node:assert/strict";
import TaskModel from "../../../src/model/TaskModel.js";
import Task from "../../../src/domain/entities/Task.js";
import { TaskPriority } from "../../../src/domain/enums/TaskPriority.js";
import { TaskStatus } from "../../../src/domain/enums/TaskStatus.js";
import { createPoolMock } from "../../test.js";

const row = {
    id: 1, user_id: 10, title: "Estudar", content: "Testes",
    priority: TaskPriority.HIGH, status: TaskStatus.PENDING, category_id: 2, created_at: "2026-01-01",
};
const payload = {
    userId: 10, categoryId: 2, title: "Estudar", content: "Testes",
    priority: TaskPriority.HIGH, status: TaskStatus.PENDING,
};
const dbErr = new Error("DB error");

describe("TaskModel", () => {
    it("findById: retorna Task", async () => {
        const result = await new TaskModel(createPoolMock({ rows: [row] }).pool).findById(1);
        assert.ok(result instanceof Task);
        assert.equal(result.getId(), 1);
    });
    it("findById: retorna null quando não existe", async () => {
        assert.equal(await new TaskModel(createPoolMock({ rows: [] }).pool).findById(99), null);
    });

    it("findAll: retorna lista de Task", async () => {
        const result = await new TaskModel(createPoolMock({ rows: [row] }).pool).findAll(10);
        assert.equal(result.length, 1);
        assert.ok(result[0] instanceof Task);
    });
    it("findAll: propaga erro", () =>
        assert.rejects(() => new TaskModel({ execute: async () => { throw dbErr; } }).findAll(10), dbErr));

    it("findByCategoryId: retorna tarefas da categoria", async () => {
        const result = await new TaskModel(createPoolMock({ rows: [row] }).pool).findByCategoryId(10, 2);
        assert.equal(result[0].getCategoryId(), 2);
    });
    it("findByCategoryId: propaga erro", () =>
        assert.rejects(() => new TaskModel({ execute: async () => { throw dbErr; } }).findByCategoryId(10, 2), dbErr));

    it("insert: insere e libera conexão", async () => {
        const { pool, state } = createPoolMock({ rows: [row] });
        const result = await new TaskModel(pool).insert(payload);
        assert.ok(result instanceof Task);
        assert.equal(state.released, true);
    });
    it("insert: propaga erro e libera conexão", async () => {
        const { pool, state } = createPoolMock({ error: dbErr });
        await assert.rejects(() => new TaskModel(pool).insert(payload), dbErr);
        assert.equal(state.released, true);
    });

    it("update: atualiza e retorna Task", async () => {
        const { pool } = createPoolMock({ rows: [{ ...row, title: "Atualizada" }] });
        const result = await new TaskModel(pool).update(1, { ...payload, title: "Atualizada" });
        assert.equal(result.getTitle(), "Atualizada");
    });
    it("update: propaga erro", () =>
        assert.rejects(() => new TaskModel(createPoolMock({ error: dbErr }).pool).update(1, payload), dbErr));

    it("delete: deleta e retorna Task", async () => {
        const result = await new TaskModel(createPoolMock({ rows: [row] }).pool).delete(1);
        assert.equal(result.getId(), 1);
    });
    it("delete: propaga erro", () =>
        assert.rejects(() => new TaskModel(createPoolMock({ rows: [row], error: dbErr }).pool).delete(1), dbErr));
});
