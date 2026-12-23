import { Router } from 'express';

import { createTaskRoutes } from './taskRoutes.js';
import { createUserRoutes } from './userRoutes.js';
import { createCategoryRoutes } from './categoryRoutes.js';
import { createAuthRoutes } from './authRoutes.js';

export function createRoutes(controllers) {
    const router = Router();

    router.use('/auth', createAuthRoutes(controllers.auth));
    router.use('/tasks', createTaskRoutes(controllers.task));
    router.use('/users', createUserRoutes(controllers.user));
    router.use('/categories', createCategoryRoutes(controllers.category));

    return router;
}