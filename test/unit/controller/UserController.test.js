import { describe, it } from "node:test";
import assert from "node:assert/strict";
import UserController from "../../../src/controller/UserController.js";
import User from "../../../src/domain/entities/User.js";
import { createRes } from "../../test.js";

const userJson = { id: 1, name: "Richard", email: "richard@example.com" };
const makeUser = () => new User(userJson);
const err = new Error("falha");

describe("UserController", () => {
    it("findMe: retorna 200 com usuário", async () => {
        const res = createRes();
        await new UserController({ findMe: async () => makeUser() }).findMe({ userId: 1 }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, userJson);
    });
    it("findMe: propaga erro", () =>
        assert.rejects(() => new UserController({ findMe: async () => { throw err; } }).findMe({ userId: 99 }, createRes()), err));

    it("updateMe: retorna 200 com usuário atualizado", async () => {
        const res = createRes();
        await new UserController({ updateMe: async () => makeUser() }).updateMe({ userId: 1, body: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, userJson);
    });
    it("updateMe: propaga erro", () =>
        assert.rejects(() => new UserController({ updateMe: async () => { throw err; } }).updateMe({ userId: 1, body: {} }, createRes()), err));

    it("deleteMe: retorna 200 com usuário removido", async () => {
        const res = createRes();
        await new UserController({ deleteMe: async () => makeUser() }).deleteMe({ userId: 1, token: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, userJson);
    });
    it("deleteMe: propaga erro", () =>
        assert.rejects(() => new UserController({ deleteMe: async () => { throw err; } }).deleteMe({ userId: 99, token: null }, createRes()), err));
});
