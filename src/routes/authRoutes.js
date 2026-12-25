import { Router } from 'express';

export function createAuthRoutes(authController, authMiddleware) {
    const router = Router();

    router.post('/login', authController.login.bind(authController));
    router.post('/register', authController.register.bind(authController));
    router.post('/logout', authMiddleware, authController.logout.bind(authController));

    return router;
}