import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import User from "../../../src/domain/entities/User.js";
import { registerTestHooks } from "../../test.js";
import { createTestApp, makeAuthHeader } from "../createTestApp.js";

registerTestHooks();

const makeUser = (overrides = {}) =>
    new User({ id: 10, name: "Richard", email: "richard@example.com", ...overrides });

describe("/api/users", () => {
    it("GET /me: retorna 200 com o usuário autenticado", async () => {
        const { app } = createTestApp({ userModel: { findById: async () => makeUser() } });
        const { header } = makeAuthHeader(10);
        const res = await request(app).get("/api/users/me").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { id: 10, name: "Richard", email: "richard@example.com" });
    });
    it("GET /me: retorna 401 sem token", async () => {
        const { app } = createTestApp();
        const res = await request(app).get("/api/users/me");

        assert.equal(res.status, 401);
        assert.equal(res.body.code, "TOKEN_MISSING");
    });

    it("PATCH /me: atualiza usuário e retorna 200", async () => {
        const userModel = {
            findById: async () => makeUser(),
            update: async ({ id, name, email }) => new User({ id, name, email }),
        };
        const { app } = createTestApp({ userModel });
        const { header } = makeAuthHeader(10);
        const res = await request(app)
            .patch("/api/users/me")
            .set("Authorization", header)
            .send({ name: "Richard Silva" });

        assert.equal(res.status, 200);
        assert.equal(res.body.name, "Richard Silva");
    });
    it("PATCH /me: retorna 400 com payload vazio", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).patch("/api/users/me").set("Authorization", header).send({});

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "EMPTY_UPDATE_DATA");
    });

    it("DELETE /me: remove usuário e revoga o token", async () => {
        const user = makeUser();
        const userModel = { findById: async () => user, delete: async () => user };
        const { app, revokedTokens } = createTestApp({ userModel });
        const { header, jti } = makeAuthHeader(10);
        const res = await request(app).delete("/api/users/me").set("Authorization", header);

        assert.equal(res.status, 200);
        assert.equal(res.body.id, 10);
        assert.equal(revokedTokens.has(jti), true);
    });
    it("DELETE /me: retorna 404 quando usuário não existe", async () => {
        const { app } = createTestApp();
        const { header } = makeAuthHeader(10);
        const res = await request(app).delete("/api/users/me").set("Authorization", header);

        assert.equal(res.status, 404);
        assert.equal(res.body.code, "USER_NOT_FOUND");
    });
});
