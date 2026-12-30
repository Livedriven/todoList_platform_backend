import assert from "node:assert/strict";
import dotenv from "dotenv";
import { after, before } from "node:test";

const DEFAULT_TEST_ENV = { NODE_ENV: "test", JWT_SECRET: "test-jwt-secret" };
let envSnapshot = null;

// Carrega as variáveis de ambiente para os testes, preservando o process.env original
export function setupTestEnv(overrides = {}) {
    if (envSnapshot === null) envSnapshot = { ...process.env };
    dotenv.config({ quiet: true });
    process.env.NODE_ENV = DEFAULT_TEST_ENV.NODE_ENV;
    if (!process.env.JWT_SECRET) process.env.JWT_SECRET = DEFAULT_TEST_ENV.JWT_SECRET;
    for (const [k, v] of Object.entries(overrides)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    }
}

// Restaura o process.env original e encerra o pool do MySQL se informado
export async function cleanupTestEnv({ pool } = {}) {
    if (pool?.end) await pool.end();
    if (envSnapshot !== null) {
        for (const k of Object.keys(process.env)) {
            if (!(k in envSnapshot)) delete process.env[k];
        }
        Object.assign(process.env, envSnapshot);
        envSnapshot = null;
    }
}

// Registra os hooks before/after do node:test para preparar e limpar o ambiente
export function registerTestHooks({ env = {}, pool } = {}) {
    before(() => setupTestEnv(env));
    after(async () => cleanupTestEnv({ pool }));
}

// Cria um mock simples de resposta Express para testes de controller
export function createRes() {
    return {
        statusCode: null,
        body: null,
        ended: false,
        status(code) { this.statusCode = code; return this; },
        json(payload) { this.body = payload; return this; },
        end() { this.ended = true; return this; },
    };
}

// Verifica se o erro lançado é AppError com status e código esperados
export function isAppError(statusCode, code) {
    return (err) => err.name === "AppError" && err.statusCode === statusCode && err.code === code;
}

// Garante rejeição de função assíncrona com AppError
export function assertRejectsAppError(fn, statusCode, code) {
    return assert.rejects(fn, isAppError(statusCode, code));
}

// Cria um mock de pool MySQL para testes de model
export function createPoolMock({ rows = [], error = null, insertId = 1, onExecute } = {}) {
    const exec = async (sql, params) => {
        if (onExecute) return onExecute(sql, params);
        if (sql.startsWith("SELECT")) return [rows];
        if (error) throw error;
        return [{}];
    };
    const state = { released: false };
    const connection = {
        execute: exec,
        query: async () => [[{ id: insertId }]],
        release: () => { state.released = true; },
    };
    return {
        state,
        pool: { execute: exec, getConnection: async () => connection },
    };
}
