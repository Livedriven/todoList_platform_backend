import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Task from "../../../src/domain/entities/Task.js";
import Category from "../../../src/domain/entities/Category.js";
import { TaskPriority } from "../../../src/domain/enums/TaskPriority.js";
import { TaskStatus } from "../../../src/domain/enums/TaskStatus.js";
import { registerTestHooks } from "../../test.js";
import { createTestApp, makeAuthHeader } from "../createTestApp.js";

registerTestHooks();

const taskJson = {
    id: 1, userId: 10, categoryId: 2, title: "Estudar", content: "Testes",
    priority: TaskPriority.HIGH, status: TaskStatus.PENDING, createdAt: "2026-01-01",
};
const makeTask = (overrides = {}) => new Task({ ...taskJson, ...overrides });
const makeCat = () => new Category({ id: 2, userId: 10, category: "Estudos", createdAt: "2026-01-01" });

describe("/api/tasks", () => {
    it("GET /: lista tarefas do usuário autenticado", async () => {
        const { app } = createTestApp({ taskModel: { findAll: async () => [makeTask()] } });
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/tasks").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, [taskJson]);
    });
    it("GET /: retorna 401 sem token", async () => {
        const { app } = createTestApp();
        const res = await request(app).get("/api/tasks");

        assert.equal(res.status, 401);
        assert.equal(res.body.code, "TOKEN_MISSING");
    });

    it("GET /:id: retorna tarefa do usuário", async () => {
        const { app } = createTestApp({ taskModel: { findById: async () => makeTask() } });
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/tasks/1").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("GET /:id: retorna 404 quando não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/tasks/99").set("Authorization", header);

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "TASK_NOT_FOUND");
    });

    it("POST /: cria tarefa e retorna 201", async () => {
        const { app } = createTestApp({
            categoryModel: { findById: async () => makeCat() },
            taskModel: { insert: async (d) => makeTask(d) },
        });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .post("/api/tasks")
            .set("Authorization", header)
            .send({ categoryId: 2, title: "Estudar", content: "Testes", priority: TaskPriority.HIGH });

        assert.equal(res.status, 201);
        assert.equal(res.body.title, "Estudar");
    });
    it("POST /: retorna 400 com dados inválidos", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .post("/api/tasks")
            .set("Authorization", header)
            .send({ title: "", content: "Texto", priority: TaskPriority.LOW });

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "INVALID_TASK_DATA");
    });

    it("PUT /:id: atualiza tarefa e retorna 200", async () => {
        const taskModel = {
            findById: async () => makeTask(),
            update: async (id, d) => makeTask({ id, ...d }),
        };
        const { app } = createTestApp({ taskModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .put("/api/tasks/1")
            .set("Authorization", header)
            .send({ title: "Atualizada", content: "Novo texto", priority: TaskPriority.LOW, status: TaskStatus.COMPLETED });

        assert.equal(res.status, 200);
        assert.equal(res.body.title, "Atualizada");
        assert.equal(res.body.status, TaskStatus.COMPLETED);
    });
    it("PUT /:id: retorna 400 com payload vazio", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).put("/api/tasks/1").set("Authorization", header).send({});

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "EMPTY_UPDATE_DATA");
    });

    it("PATCH /:id: atualiza status parcialmente e retorna 200", async () => {
        const taskModel = {
            findById: async () => makeTask(),
            update: async (id, d) => makeTask({ id, ...d }),
        };
        const { app } = createTestApp({ taskModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .patch("/api/tasks/1")
            .set("Authorization", header)
            .send({ status: TaskStatus.IN_PROGRESS });

        assert.equal(res.status, 200);
        assert.equal(res.body.status, TaskStatus.IN_PROGRESS);
    });
    it("PATCH /:id: retorna 404 quando tarefa não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .patch("/api/tasks/99")
            .set("Authorization", header)
            .send({ status: TaskStatus.COMPLETED });

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "TASK_NOT_FOUND");
    });

    it("DELETE /:id: remove tarefa e retorna 200", async () => {
        const task = makeTask();
        const taskModel = { findById: async () => task, delete: async () => task };
        const { app } = createTestApp({ taskModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app).delete("/api/tasks/1").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, taskJson);
    });
    it("DELETE /:id: retorna 404 quando não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).delete("/api/tasks/99").set("Authorization", header);

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "TASK_NOT_FOUND");
    });
});
