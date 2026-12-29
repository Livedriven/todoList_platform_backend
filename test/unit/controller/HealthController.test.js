import { describe, it } from "node:test";
import assert from "node:assert/strict";
import HealthController from "../../../src/controller/HeathController.js";
import { createRes } from "../../test.js";

describe("HealthController", () => {
    it("check: retorna 200 quando banco responde", async () => {
        const res = createRes();
        await new HealthController({ execute: async () => [[{ 1: 1 }]] }).check({}, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, { status: "healthy", database: "connected" });
    });

    it("check: retorna 503 quando banco falha", async () => {
        const original = console.error;
        console.error = () => {};
        try {
            const res = createRes();
            await new HealthController({ execute: async () => { throw new Error("DB down"); } }).check({}, res);
            assert.equal(res.statusCode, 503);
            assert.deepEqual(res.body, { status: "unhealthy", database: "disconnected" });
        } finally {
            console.error = original;
        }
    });
});
