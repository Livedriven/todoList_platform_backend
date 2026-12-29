import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import request from "supertest";
import User from "../../../src/domain/entities/User.js";
import { registerTestHooks } from "../../test.js";
import { createTestApp, makeAuthHeader } from "../createTestApp.js";

registerTestHooks();

describe("/api/auth", () => {
    it("POST /register: cadastra usuário e retorna 201", async () => {
        const userModel = {
            insert: async ({ name, email }) => new User({ id: 1, name, email }),
        };
        const { app } = createTestApp({ userModel });
        const res = await request(app)
            .post("/api/auth/register")
            .send({ name: "Richard", email: "richard@example.com", password: "password123" });

        assert.equal(res.status, 201);
        assert.deepEqual(res.body, { id: 1, name: "Richard", email: "richard@example.com" });
    });
    it("POST /register: retorna 400 com dados inválidos", async () => {
        const { app } = createTestApp();
        const res = await request(app)
            .post("/api/auth/register")
            .send({ name: "ab", email: "invalido", password: "123" });

        assert.equal(res.status, 400);
        assert.equal(res.body.code, "INVALID_REGISTER_DATA");
    });

    it("POST /login: retorna 200 com token e usuário", async () => {
        const passwordHash = await bcrypt.hash("password123", 10);
        const userModel = {
            findByEmailForAuthentication: async () => ({
                id: 1, name: "Richard", email: "richard@example.com", passwordHash,
            }),
        };
        const { app } = createTestApp({ userModel });
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: "richard@example.com", password: "password123" });

        assert.equal(res.status, 200);
        assert.equal(typeof res.body.token, "string");
        assert.deepEqual(res.body.user, { id: 1, name: "Richard", email: "richard@example.com" });
    });
    it("POST /login: retorna 401 com credenciais inválidas", async () => {
        const { app } = createTestApp();
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: "richard@example.com", password: "errada" });

        assert.equal(res.status, 401);
        assert.equal(res.body.code, "INVALID_CREDENTIALS");
    });

    it("POST /logout: revoga token e retorna 204", async () => {
        const { app, revokedTokens } = createTestApp();
        const { header, jti } = makeAuthHeader(1);
        const res = await request(app).post("/api/auth/logout").set("Authorization", header);

        assert.equal(res.status, 204);
        assert.equal(revokedTokens.has(jti), true);
    });
    it("POST /logout: retorna 401 sem token", async () => {
        const { app } = createTestApp();
        const res = await request(app).post("/api/auth/logout");

        assert.equal(res.status, 401);
        assert.equal(res.body.code, "TOKEN_MISSING");
    });
});
