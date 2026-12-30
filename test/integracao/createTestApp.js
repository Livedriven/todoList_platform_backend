import express from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import HealthController from "../../src/controller/HeathController.js";
import AuthController from "../../src/controller/AuthController.js";
import UserController from "../../src/controller/UserController.js";
import CategoryController from "../../src/controller/CategoryController.js";
import TaskController from "../../src/controller/TaskController.js";
import AuthService from "../../src/service/AuthService.js";
import UserService from "../../src/service/UserService.js";
import CategoryService from "../../src/service/CategoryService.js";
import TaskService from "../../src/service/TaskService.js";
import { createRoutes } from "../../src/routes/routes.js";
import { createAuthMiddleware } from "../../src/middleware/authMiddleware.js";
import { notFoundMiddleware } from "../../src/middleware/notFoundMiddleware.js";
import { errorMiddleware } from "../../src/middleware/errorMiddleware.js";

// Cria um app Express real conectado a doubles em memória dos models e do pool
export function createTestApp(doubles = {}) {
    const pool = doubles.pool ?? { execute: async () => [[{ 1: 1 }]] };
    const revokedTokens = new Set();

    const userModel = doubles.userModel ?? {
        findById: async () => null,
        findByEmailForAuthentication: async () => null,
        insert: async () => null,
        update: async () => null,
        updatePassword: async () => null,
        delete: async () => null,
    };
    const revokedTokenModel = doubles.revokedTokenModel ?? {
        insert: async (jti) => { revokedTokens.add(jti); },
        exists: async (jti) => revokedTokens.has(jti),
    };
    const categoryModel = doubles.categoryModel ?? {
        findAll: async () => [],
        findById: async () => null,
        insert: async () => null,
        update: async () => null,
        delete: async () => null,
    };
    const taskModel = doubles.taskModel ?? {
        findAll: async () => [],
        findByCategoryId: async () => [],
        findById: async () => null,
        insert: async () => null,
        update: async () => null,
        delete: async () => null,
    };

    const controllers = {
        health: new HealthController(pool),
        auth: new AuthController(new AuthService(userModel, revokedTokenModel)),
        user: new UserController(new UserService(userModel, revokedTokenModel)),
        category: new CategoryController(new CategoryService(categoryModel)),
        task: new TaskController(new TaskService(taskModel, categoryModel)),
    };

    const app = express();
    app.use(express.json());
    app.use("/api", createRoutes(controllers, createAuthMiddleware(revokedTokenModel)));
    app.use(notFoundMiddleware);
    app.use(errorMiddleware);

    return { app, revokedTokens };
}

// Gera header Authorization Bearer com JWT válido para os testes
export function makeAuthHeader(userId = 10, jti = randomUUID()) {
    const token = jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: "1h",
        jwtid: jti,
    });
    return { header: `Bearer ${token}`, jti };
}
