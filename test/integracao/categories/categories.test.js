import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import Category from "../../../src/domain/entities/Category.js";
import { registerTestHooks } from "../../test.js";
import { createTestApp, makeAuthHeader } from "../createTestApp.js";

registerTestHooks();

const catJson = { id: 1, userId: 10, category: "Estudos", createdAt: "2026-01-01" };
const makeCat = (overrides = {}) => new Category({ ...catJson, ...overrides });

describe("/api/categories", () => {
    it("GET /: lista categorias do usuário autenticado", async () => {
        const { app } = createTestApp({ categoryModel: { findAll: async () => [makeCat()] } });
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/categories").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, [catJson]);
    });
    it("GET /: retorna 401 sem token", async () => {
        const { app } = createTestApp();
        const res = await request(app).get("/api/categories");

        assert.equal(res.status, 401);
        assert.equal(res.body.code, "TOKEN_MISSING");
    });

    it("GET /:id: retorna categoria do usuário", async () => {
        const { app } = createTestApp({ categoryModel: { findById: async () => makeCat() } });
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/categories/1").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, catJson);
    });
    it("GET /:id: retorna 404 quando não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/categories/99").set("Authorization", header);

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "CATEGORY_NOT_FOUND");
    });

    it("POST /: cria categoria e retorna 201", async () => {
        const categoryModel = { insert: async (d) => makeCat({ ...d, id: 2 }) };
        const { app } = createTestApp({ categoryModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .post("/api/categories")
            .set("Authorization", header)
            .send({ category: "Trabalho" });

        assert.equal(res.status, 201);
        assert.equal(res.body.category, "Trabalho");
    });
    it("POST /: retorna 400 com nome vazio", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .post("/api/categories")
            .set("Authorization", header)
            .send({ category: "" });

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "INVALID_CATEGORY_DATA");
    });

    it("PUT /:id: atualiza categoria e retorna 200", async () => {
        const categoryModel = {
            findById: async () => makeCat(),
            update: async (id, d) => makeCat({ id, ...d }),
        };
        const { app } = createTestApp({ categoryModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .put("/api/categories/1")
            .set("Authorization", header)
            .send({ category: "Projetos" });

        assert.equal(res.status, 200);
        assert.equal(res.body.category, "Projetos");
    });
    it("PUT /:id: retorna 400 com payload vazio", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).put("/api/categories/1").set("Authorization", header).send({});

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "EMPTY_UPDATE_DATA");
    });

    it("DELETE /:id: remove categoria e retorna 200", async () => {
        const cat = makeCat();
        const categoryModel = { findById: async () => cat, delete: async () => cat };
        const { app } = createTestApp({ categoryModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app).delete("/api/categories/1").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, catJson);
    });
    it("DELETE /:id: retorna 404 quando não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).delete("/api/categories/99").set("Authorization", header);

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "CATEGORY_NOT_FOUND");
    });
});
