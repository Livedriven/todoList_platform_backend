import { Router } from 'express';

export function createAuthRoutes(authController) {
    const router = Router();

    router.post('/login', authController.login.bind(authController));
    router.post('/register', authController.register.bind(authController));

    return router;
}