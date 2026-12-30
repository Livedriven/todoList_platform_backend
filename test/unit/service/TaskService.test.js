import { describe, it } from "node:test";
import assert from "node:assert/strict";
import TaskService from "../../../src/service/TaskService.js";
import Task from "../../../src/domain/entities/Task.js";
import Category from "../../../src/domain/entities/Category.js";
import { TaskPriority } from "../../../src/domain/enums/TaskPriority.js";
import { TaskStatus } from "../../../src/domain/enums/TaskStatus.js";
import { assertRejectsAppError } from "../../test.js";

const makeTask = (overrides = {}) => new Task({
    id: 1, userId: 10, categoryId: 2, title: "Estudar", content: "Testes",
    priority: TaskPriority.HIGH, status: TaskStatus.PENDING, createdAt: "2026-01-01", ...overrides,
});
const makeCategory = () => new Category({ id: 2, userId: 10, category: "Estudos", createdAt: "2026-01-01" });

describe("TaskService", () => {
    it("findAll: lista tarefas do usuário", async () => {
        const tasks = [makeTask()];
        assert.deepEqual(await new TaskService({ findAll: async () => tasks }, {}).findAll(10), tasks);
    });
    it("findAll: falha com categoria inexistente", () => {
        const service = new TaskService({}, { findById: async () => null });
        return assertRejectsAppError(() => service.findAll(10, { categoryId: 99 }), 404, "CATEGORY_NOT_FOUND");
    });

    it("findById: retorna tarefa do usuário", async () => {
        const task = makeTask();
        assert.equal(await new TaskService({ findById: async () => task }, {}).findById(1, 10), task);
    });
    it("findById: falha se for de outro usuário", () => {
        const service = new TaskService({ findById: async () => makeTask({ userId: 99 }) }, {});
        return assertRejectsAppError(() => service.findById(1, 10), 404, "TASK_NOT_FOUND");
    });

    it("create: cria tarefa com categoria do usuário", async () => {
        const task = makeTask();
        const service = new TaskService({ insert: async () => task }, { findById: async () => makeCategory() });
        const result = await service.create(
            { categoryId: 2, title: "Estudar", content: "Testes", priority: TaskPriority.HIGH }, 10
        );
        assert.equal(result, task);
    });
    it("create: falha com dados inválidos", () => {
        const service = new TaskService({}, {});
        return assertRejectsAppError(
            () => service.create({ title: "", content: "Texto", priority: TaskPriority.LOW }, 10),
            400, "INVALID_TASK_DATA"
        );
    });

    it("update: atualiza tarefa do usuário", async () => {
        const updated = makeTask({ title: "Novo", status: TaskStatus.COMPLETED });
        const model = { findById: async () => makeTask(), update: async () => updated };
        const result = await new TaskService(model, {}).update(1, 10, { title: "Novo", status: TaskStatus.COMPLETED });
        assert.equal(result, updated);
    });
    it("update: falha com payload vazio", () => {
        return assertRejectsAppError(() => new TaskService({}, {}).update(1, 10, {}), 400, "EMPTY_UPDATE_DATA");
    });

    it("delete: remove tarefa do usuário", async () => {
        const task = makeTask();
        const model = { findById: async () => task, delete: async () => task };
        assert.equal(await new TaskService(model, {}).delete(1, 10), task);
    });
    it("delete: falha se tarefa não existir", () => {
        const service = new TaskService({ findById: async () => null }, {});
        return assertRejectsAppError(() => service.delete(1, 10), 404, "TASK_NOT_FOUND");
    });
});
