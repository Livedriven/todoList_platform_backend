import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'node:url';
import { pool } from '../database/pool.js';

import HealthController from '../controller/HeathController.js';
import TaskModel from '../model/TaskModel.js';
import TaskService from '../service/TaskService.js';
import TaskController from '../controller/TaskController.js';
import UserModel from '../model/UserModel.js';
import UserService from '../service/UserService.js';
import UserController from '../controller/UserController.js';
import AuthController from '../controller/AuthController.js';
import AuthService from '../service/AuthService.js';
import CategoryModel from '../model/CategoryModel.js';
import CategoryService from '../service/CategoryService.js';
import CategoryController from '../controller/CategoryController.js';
import RevokedTokenModel from '../model/RevokedTokenModel.js';

import { createRoutes } from '../routes/routes.js';
import { errorMiddleware } from '../middleware/errorMiddleware.js';
import { notFoundMiddleware } from '../middleware/notFoundMiddleware.js';
import { createAuthMiddleware } from '../middleware/authMiddleware.js';

export const app = express();

app.use(express.json());

//Documentação com swagger no navegador
const openapiPath = fileURLToPath(new URL('../../openapi.yaml', import.meta.url));
app.get('/openapi.yaml', (_req, res) => {
    res.type('application/yaml').sendFile(openapiPath);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(null, {
    swaggerOptions: { url: '/openapi.yaml' }
}));

// Auth
const userModel = new UserModel(pool);
const revokedTokenModel = new RevokedTokenModel(pool);

const authService = new AuthService(userModel, revokedTokenModel);
const authController = new AuthController(authService);

// User
const userService = new UserService(userModel, revokedTokenModel);
const userController = new UserController(userService);

// Health Check
const healthController = new HealthController(pool);

//Category
const categoryModel = new CategoryModel(pool);
const categoryService = new CategoryService(categoryModel);
const categoryController = new CategoryController(categoryService);

// Task
const taskModel = new TaskModel(pool);
const taskService = new TaskService(taskModel,categoryModel);
const taskController = new TaskController(taskService);

//Object Controllers

const controllers = {
    auth: authController,
    user: userController,
    task: taskController,
    category: categoryController,
    health: healthController
}

// Rotas
const authMiddleware = createAuthMiddleware(revokedTokenModel);
const router = createRoutes(controllers,authMiddleware);

app.use('/api', router);

// Middlewares de tratamento
app.use(notFoundMiddleware);
app.use(errorMiddleware);