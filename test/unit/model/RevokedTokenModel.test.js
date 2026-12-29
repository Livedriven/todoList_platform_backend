import { describe, it } from "node:test";
import assert from "node:assert/strict";
import RevokedTokenModel from "../../../src/model/RevokedTokenModel.js";

const dbErr = new Error("DB error");

describe("RevokedTokenModel", () => {
    it("insert: grava jti e expiresAt", async () => {
        let params;
        const pool = { execute: async (_sql, p) => { params = p; return [{}]; } };
        const expiresAt = new Date("2026-12-31T00:00:00.000Z");
        await new RevokedTokenModel(pool).insert("jti-123", expiresAt);
        assert.deepEqual(params, ["jti-123", expiresAt]);
    });
    it("insert: propaga erro", () =>
        assert.rejects(() => new RevokedTokenModel({ execute: async () => { throw dbErr; } }).insert("jti-123", new Date()), dbErr));

    it("exists: retorna true quando token existe", async () => {
        assert.equal(await new RevokedTokenModel({ execute: async () => [[{ 1: 1 }]] }).exists("jti-123"), true);
    });
    it("exists: propaga erro", () =>
        assert.rejects(() => new RevokedTokenModel({ execute: async () => { throw dbErr; } }).exists("jti-123"), dbErr));
});
