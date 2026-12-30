import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createTestApp } from "../createTestApp.js";

describe("GET /api/health", () => {
    it("retorna 200 quando o banco está conectado", async () => {
        const { app } = createTestApp();
        const res = await request(app).get("/api/health");
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { status: "healthy", database: "connected" });
    });

    it("retorna 503 quando o banco falha", async () => {
        const original = console.error;
        console.error = () => {};
        try {
            const { app } = createTestApp({ pool: { execute: async () => { throw new Error("DB down"); } } });
            const res = await request(app).get("/api/health");
            assert.equal(res.status, 503);
            assert.deepEqual(res.body, { status: "unhealthy", database: "disconnected" });
        } finally {
            console.error = original;
        }
    });
});
