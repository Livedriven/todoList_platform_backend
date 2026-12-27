import { Router } from 'express';

export function createUserRoutes(userController, authMiddleware) {
    const router = Router();

    router.use(authMiddleware);

    router.get('/me', userController.findMe.bind(userController));
    router.patch('/me', userController.updateMe.bind(userController));
    router.delete('/me', userController.deleteMe.bind(userController));

    return router;
}