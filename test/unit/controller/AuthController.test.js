import { describe, it } from "node:test";
import assert from "node:assert/strict";
import AuthController from "../../../src/controller/AuthController.js";
import User from "../../../src/domain/entities/User.js";
import { createRes } from "../../test.js";

const err = new Error("falha");

describe("AuthController", () => {
    it("login: retorna 200 com token e usuário", async () => {
        const data = { token: "jwt", user: { id: 1, name: "Richard", email: "richard@example.com" } };
        const res = createRes();
        await new AuthController({ login: async () => data }).login({ body: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, data);
    });
    it("login: propaga erro do service", () =>
        assert.rejects(() => new AuthController({ login: async () => { throw err; } }).login({ body: {} }, createRes()), err));

    it("logout: retorna 204", async () => {
        const res = createRes();
        await new AuthController({ logout: async () => {} }).logout({ token: { jti: "a", exp: 1 } }, res);
        assert.equal(res.statusCode, 204);
        assert.equal(res.ended, true);
    });
    it("logout: propaga erro do service", () =>
        assert.rejects(() => new AuthController({ logout: async () => { throw err; } }).logout({ token: null }, createRes()), err));

    it("register: retorna 201 com usuário cadastrado", async () => {
        const user = new User({ id: 1, name: "Richard", email: "richard@example.com" });
        const res = createRes();
        await new AuthController({ register: async () => user }).register({ body: {} }, res);
        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.body, { id: 1, name: "Richard", email: "richard@example.com" });
    });
    it("register: propaga erro do service", () =>
        assert.rejects(() => new AuthController({ register: async () => { throw err; } }).register({ body: {} }, createRes()), err));
});
