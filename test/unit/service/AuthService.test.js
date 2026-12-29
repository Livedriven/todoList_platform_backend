import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import AuthService from "../../../src/service/AuthService.js";
import User from "../../../src/domain/entities/User.js";
import { assertRejectsAppError, registerTestHooks } from "../../test.js";

registerTestHooks();

describe("AuthService", () => {
    it("login: autentica e retorna token e usuário", async () => {
        const passwordHash = await bcrypt.hash("Senha123!", 10);
        const userModel = {
            findByEmailForAuthentication: async () => ({
                id: 1, name: "Richard", email: "richard@example.com", passwordHash,
            }),
        };
        const result = await new AuthService(userModel, {}).login({
            email: "RICHARD@example.com",
            password: "Senha123!",
        });
        assert.equal(jwt.verify(result.token, process.env.JWT_SECRET).sub, "1");
        assert.deepEqual(result.user, { id: 1, name: "Richard", email: "richard@example.com" });
    });
    it("login: falha com credenciais inválidas", () => {
        const service = new AuthService({ findByEmailForAuthentication: async () => null }, {});
        return assertRejectsAppError(
            () => service.login({ email: "richard@example.com", password: "errada" }),
            401, "INVALID_CREDENTIALS"
        );
    });

    it("register: cadastra usuário com senha em hash", async () => {
        let saved;
        const user = new User({ id: 2, name: "Maria", email: "maria@example.com" });
        const service = new AuthService({ insert: async (d) => ((saved = d), user) }, {});
        const result = await service.register({ name: " Maria ", email: "MARIA@example.com", password: "password123" });
        assert.equal(result, user);
        assert.equal(saved.name, "Maria");
        assert.equal(saved.email, "maria@example.com");
        assert.equal(await bcrypt.compare("password123", saved.passwordHash), true);
    });
    it("register: falha com dados inválidos", () => {
        const service = new AuthService({}, {});
        return assertRejectsAppError(
            () => service.register({ name: "Ma", email: "maria@example.com", password: "password123" }),
            400, "INVALID_REGISTER_DATA"
        );
    });

    it("logout: revoga token válido", async () => {
        let saved;
        const exp = Math.floor(Date.now() / 1000) + 3600;
        const service = new AuthService({}, { insert: async (jti, expiresAt) => { saved = { jti, expiresAt }; } });
        await service.logout({ jti: "abc-123", exp });
        assert.equal(saved.jti, "abc-123");
        assert.equal(saved.expiresAt.getTime(), exp * 1000);
    });
    it("logout: falha com token inválido", () => {
        return assertRejectsAppError(() => new AuthService({}, {}).logout(null), 401, "TOKEN_INVALID");
    });
});
