import { Router } from 'express';

import { createTaskRoutes } from './taskRoutes.js';
import { createUserRoutes } from './userRoutes.js';
import { createCategoryRoutes } from './categoryRoutes.js';
import { createAuthRoutes } from './authRoutes.js';

export function createRoutes(controllers,authMiddleware) {
    const router = Router();

    router.get('/health', controllers.health.check.bind(controllers.health));
    router.use('/auth', createAuthRoutes(controllers.auth, authMiddleware));
    router.use('/tasks', createTaskRoutes(controllers.task,authMiddleware));
    router.use('/users', createUserRoutes(controllers.user,authMiddleware));
    router.use('/categories', createCategoryRoutes(controllers.category,authMiddleware));

    return router;
}