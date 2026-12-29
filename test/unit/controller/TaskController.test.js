import { describe, it } from "node:test";
import assert from "node:assert/strict";
import TaskController from "../../../src/controller/TaskController.js";
import Task from "../../../src/domain/entities/Task.js";
import { TaskPriority } from "../../../src/domain/enums/TaskPriority.js";
import { TaskStatus } from "../../../src/domain/enums/TaskStatus.js";
import { createRes } from "../../test.js";

const taskJson = {
    id: 1, userId: 10, categoryId: 2, title: "Estudar", content: "Testes",
    priority: TaskPriority.HIGH, status: TaskStatus.PENDING, createdAt: "2026-01-01",
};
const makeTask = () => new Task(taskJson);
const err = new Error("falha");

describe("TaskController", () => {
    it("findAll: retorna 200 com lista", async () => {
        const res = createRes();
        await new TaskController({ findAll: async () => [makeTask()] }).findAll({ userId: 10, query: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, [taskJson]);
    });
    it("findAll: propaga erro", () =>
        assert.rejects(() => new TaskController({ findAll: async () => { throw err; } }).findAll({ userId: 10, query: {} }, createRes()), err));

    it("findById: retorna 200 com tarefa", async () => {
        const res = createRes();
        await new TaskController({ findById: async () => makeTask() }).findById({ userId: 10, params: { id: "1" } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("findById: propaga erro", () =>
        assert.rejects(() => new TaskController({ findById: async () => { throw err; } }).findById({ userId: 10, params: { id: "1" } }, createRes()), err));

    it("create: retorna 201 com tarefa criada", async () => {
        const res = createRes();
        await new TaskController({ create: async () => makeTask() }).create({ userId: 10, body: {} }, res);
        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.body, taskJson);
    });
    it("create: propaga erro", () =>
        assert.rejects(() => new TaskController({ create: async () => { throw err; } }).create({ userId: 10, body: {} }, createRes()), err));

    it("update: retorna 200 com tarefa atualizada", async () => {
        const res = createRes();
        await new TaskController({ update: async () => makeTask() }).update({ userId: 10, params: { id: "1" }, body: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("update: propaga erro", () =>
        assert.rejects(() => new TaskController({ update: async () => { throw err; } }).update({ userId: 10, params: { id: "1" }, body: {} }, createRes()), err));

    it("patch: retorna 200 com tarefa atualizada", async () => {
        const res = createRes();
        await new TaskController({ update: async () => makeTask() }).patch({ userId: 10, params: { id: "1" }, body: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("patch: propaga erro", () =>
        assert.rejects(() => new TaskController({ update: async () => { throw err; } }).patch({ userId: 10, params: { id: "1" }, body: {} }, createRes()), err));

    it("delete: retorna 200 com tarefa removida", async () => {
        const res = createRes();
        await new TaskController({ delete: async () => makeTask() }).delete({ userId: 10, params: { id: "1" } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("delete: propaga erro", () =>
        assert.rejects(() => new TaskController({ delete: async () => { throw err; } }).delete({ userId: 10, params: { id: "1" } }, createRes()), err));
});
