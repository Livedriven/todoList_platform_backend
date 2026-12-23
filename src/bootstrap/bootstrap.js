import express from 'express';
import { pool } from '../database/pool.js';

import HealthController from '../controller/HeathController.js';
import TaskModel from '../model/TaskModel.js';
import TaskService from '../service/TaskService.js';
import TaskController from '../controller/TaskController.js';

import { createRouter } from '../routes/routes.js';
import { errorMiddleware } from '../middleware/errorMiddleware.js';
import { notFoundMiddleware } from '../middleware/notFoundMiddleware.js';

export const app = express();

app.use(express.json());

// Health Check
export const healthController = new HealthController(pool);

// Task
const taskModel = new TaskModel(pool);
const taskService = new TaskService(taskModel);
export const taskController = new TaskController(taskService);

// Rotas
const router = createRouter(taskController);

app.use('/api', router);

// Middlewares de tratamento
app.use(notFoundMiddleware);
app.use(errorMiddleware);