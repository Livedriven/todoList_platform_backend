import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Task from "../../../src/domain/entities/Task.js";
import { TaskPriority } from "../../../src/domain/enums/TaskPriority.js";
import { TaskStatus } from "../../../src/domain/enums/TaskStatus.js";
import { isAppError } from "../../test.js";

const valid = {
    id: 1,
    userId: 10,
    title: "Estudar",
    content: "Testes unitários",
    priority: TaskPriority.HIGH,
    status: TaskStatus.PENDING,
    categoryId: 2,
    createdAt: "2026-01-01",
};

describe("Task", () => {
    it("constructor/getters: cria tarefa válida", () => {
        const t = new Task(valid);
        assert.equal(t.getId(), 1);
        assert.equal(t.getUserId(), 10);
        assert.equal(t.getTitle(), valid.title);
        assert.equal(t.getContent(), valid.content);
        assert.equal(t.getPriority(), TaskPriority.HIGH);
        assert.equal(t.getStatus(), TaskStatus.PENDING);
        assert.equal(t.getCategoryId(), 2);
        assert.equal(t.getCreatedAt(), valid.createdAt);
    });
    it("constructor: falha com título inválido", () => {
        assert.throws(() => new Task({ ...valid, title: "" }), isAppError(400, "INVALID_TITLE"));
    });

    it("setCategoryId: aceita inteiro ou null", () => {
        const t = new Task(valid);
        t.setCategoryId("5");
        assert.equal(t.getCategoryId(), 5);
        t.setCategoryId(null);
        assert.equal(t.getCategoryId(), null);
    });
    it("setCategoryId: falha com negativo", () => {
        assert.throws(() => new Task(valid).setCategoryId(-1), isAppError(400, "INVALID_CATEGORY_ID"));
    });

    it("setPriority: atualiza valor válido", () => {
        const t = new Task(valid);
        t.setPriority(TaskPriority.LOW);
        assert.equal(t.getPriority(), TaskPriority.LOW);
    });
    it("setPriority: falha com valor inválido", () => {
        assert.throws(() => new Task(valid).setPriority("urgente"), isAppError(400, "INVALID_PRIORITY"));
    });

    it("setTitle: remove espaços extras", () => {
        const t = new Task(valid);
        t.setTitle("  Novo  ");
        assert.equal(t.getTitle(), "Novo");
    });
    it("setTitle: falha com string vazia", () => {
        assert.throws(() => new Task(valid).setTitle("   "), isAppError(400, "INVALID_TITLE"));
    });

    it("setContent: remove espaços extras", () => {
        const t = new Task(valid);
        t.setContent("  Texto  ");
        assert.equal(t.getContent(), "Texto");
    });
    it("setContent: falha com string vazia", () => {
        assert.throws(() => new Task(valid).setContent(""), isAppError(400, "INVALID_CONTENT"));
    });

    it("setStatus: atualiza valor válido", () => {
        const t = new Task(valid);
        t.setStatus(TaskStatus.COMPLETED);
        assert.equal(t.getStatus(), TaskStatus.COMPLETED);
    });
    it("setStatus: falha com valor inválido", () => {
        assert.throws(() => new Task(valid).setStatus("invalido"), isAppError(400, "INVALID_STATUS"));
    });
});
