import { describe, it } from "node:test";
import assert from "node:assert/strict";
import UserModel from "../../../src/model/UserModel.js";
import User from "../../../src/domain/entities/User.js";
import { createPoolMock } from "../../test.js";

const row = { id: 1, name: "Richard", email: "richard@example.com" };
const dbErr = new Error("DB error");

describe("UserModel", () => {
    it("findById: retorna User", async () => {
        const result = await new UserModel(createPoolMock({ rows: [row] }).pool).findById(1);
        assert.ok(result instanceof User);
        assert.equal(result.getId(), 1);
    });
    it("findById: retorna null quando não existe", async () => {
        assert.equal(await new UserModel(createPoolMock({ rows: [] }).pool).findById(99), null);
    });

    it("findByEmailForAuthentication: retorna dados com passwordHash", async () => {
        const { pool } = createPoolMock({ rows: [{ ...row, password_hash: "hash" }] });
        const result = await new UserModel(pool).findByEmailForAuthentication("richard@example.com");
        assert.deepEqual(result, { ...row, passwordHash: "hash" });
    });
    it("findByEmailForAuthentication: retorna null quando não existe", async () => {
        assert.equal(await new UserModel(createPoolMock({ rows: [] }).pool).findByEmailForAuthentication("x@x.com"), null);
    });

    it("findByEmail: retorna User", async () => {
        const result = await new UserModel(createPoolMock({ rows: [row] }).pool).findByEmail("richard@example.com");
        assert.ok(result instanceof User);
    });
    it("findByEmail: retorna null quando não existe", async () => {
        assert.equal(await new UserModel(createPoolMock({ rows: [] }).pool).findByEmail("x@x.com"), null);
    });

    it("insert: insere e libera conexão", async () => {
        const { pool, state } = createPoolMock({ rows: [row] });
        const result = await new UserModel(pool).insert({ name: "Richard", email: "richard@example.com", passwordHash: "hash" });
        assert.ok(result instanceof User);
        assert.equal(state.released, true);
    });
    it("insert: propaga erro e libera conexão", async () => {
        const { pool, state } = createPoolMock({ error: dbErr });
        await assert.rejects(() => new UserModel(pool).insert({ name: "Richard", email: "richard@example.com", passwordHash: "hash" }), dbErr);
        assert.equal(state.released, true);
    });

    it("update: atualiza e retorna User", async () => {
        const { pool } = createPoolMock({ rows: [{ ...row, name: "Richard Silva" }] });
        const result = await new UserModel(pool).update({ ...row, name: "Richard Silva" });
        assert.equal(result.getName(), "Richard Silva");
    });
    it("update: propaga erro", () =>
        assert.rejects(() => new UserModel(createPoolMock({ error: dbErr }).pool).update(row), dbErr));

    it("updatePassword: atualiza e retorna User", async () => {
        const { pool } = createPoolMock({ rows: [row] });
        const result = await new UserModel(pool).updatePassword({ ...row, passwordHash: "new-hash" });
        assert.equal(result.getId(), 1);
    });
    it("updatePassword: falha sem passwordHash", () =>
        assert.rejects(() => new UserModel({}).updatePassword({ ...row, passwordHash: "" }), { message: "passwordHash é obrigatório." }));

    it("delete: deleta e retorna User", async () => {
        const result = await new UserModel(createPoolMock({ rows: [row] }).pool).delete(1);
        assert.equal(result.getId(), 1);
    });
    it("delete: propaga erro", () =>
        assert.rejects(() => new UserModel(createPoolMock({ rows: [row], error: dbErr }).pool).delete(1), dbErr));
});
