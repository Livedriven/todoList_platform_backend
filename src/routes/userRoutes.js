import { Router } from 'express';

export function createUserRoutes(userController, authMiddleware) {
    const router = Router();

    router.use(authMiddleware);

    router.get('/me', userController.findMe.bind(userController));
    router.patch('/me', userController.updateMe.bind(userController));

    return router;
}