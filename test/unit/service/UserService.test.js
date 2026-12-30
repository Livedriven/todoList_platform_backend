import { describe, it } from "node:test";
import assert from "node:assert/strict";
import UserService from "../../../src/service/UserService.js";
import User from "../../../src/domain/entities/User.js";
import { assertRejectsAppError } from "../../test.js";

const makeUser = (overrides = {}) =>
    new User({ id: 1, name: "Richard", email: "richard@example.com", ...overrides });

describe("UserService", () => {
    it("findMe: retorna usuário autenticado", async () => {
        const user = makeUser();
        assert.equal(await new UserService({ findById: async () => user }).findMe(1), user);
    });
    it("findMe: falha se usuário não existir", () => {
        const service = new UserService({ findById: async () => null });
        return assertRejectsAppError(() => service.findMe(1), 404, "USER_NOT_FOUND");
    });

    it("updateMe: atualiza dados do usuário", async () => {
        const updated = makeUser({ name: "Richard Silva" });
        const model = { findById: async () => makeUser(), update: async () => updated };
        assert.equal(await new UserService(model).updateMe(1, { name: "Richard Silva" }), updated);
    });
    it("updateMe: falha com payload vazio", () => {
        return assertRejectsAppError(() => new UserService({}).updateMe(1, {}), 400, "EMPTY_UPDATE_DATA");
    });

    it("deleteMe: exclui usuário e revoga token", async () => {
        let revoked;
        const user = makeUser();
        const exp = Math.floor(Date.now() / 1000) + 3600;
        const model = { findById: async () => user, delete: async () => user };
        const revokedModel = { insert: async (jti, expiresAt) => { revoked = { jti, expiresAt }; } };
        const result = await new UserService(model, revokedModel).deleteMe(1, { jti: "token-1", exp });
        assert.equal(result, user);
        assert.equal(revoked.jti, "token-1");
        assert.equal(revoked.expiresAt.getTime(), exp * 1000);
    });
    it("deleteMe: falha se usuário não existir", () => {
        const service = new UserService({ findById: async () => null });
        return assertRejectsAppError(() => service.deleteMe(1), 404, "USER_NOT_FOUND");
    });
});
