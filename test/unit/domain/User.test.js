import { describe, it } from "node:test";
import assert from "node:assert/strict";
import User from "../../../src/domain/entities/User.js";
import { isAppError } from "../../test.js";

const valid = { id: 1, name: "Richard", email: "richard@example.com" };

describe("User", () => {
    it("constructor/getters: cria usuário válido", () => {
        const u = new User(valid);
        assert.equal(u.getId(), 1);
        assert.equal(u.getName(), "Richard");
        assert.equal(u.getEmail(), "richard@example.com");
    });
    it("constructor: falha com e-mail inválido", () => {
        assert.throws(() => new User({ ...valid, email: "invalido" }), isAppError(400, "INVALID_EMAIL"));
    });

    it("setEmail: normaliza e-mail válido", () => {
        const u = new User(valid);
        u.setEmail("  NOVO@Example.COM  ");
        assert.equal(u.getEmail(), "novo@example.com");
    });
    it("setEmail: falha sem @", () => {
        assert.throws(() => new User(valid).setEmail("sem-arroba"), isAppError(400, "INVALID_EMAIL"));
    });

    it("setName: remove espaços extras", () => {
        const u = new User(valid);
        u.setName("  Maria Silva  ");
        assert.equal(u.getName(), "Maria Silva");
    });
    it("setName: falha com menos de 3 caracteres", () => {
        assert.throws(() => new User(valid).setName("ab"), isAppError(400, "INVALID_NAME"));
    });
});
