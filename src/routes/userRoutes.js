import { Router } from 'express';

export function createTaskRoutes(userController,authMiddleware) {
    const router = Router();

    router.use(authMiddleware);

    router.get('/:id', userController.findById.bind(userController));
    router.get('/', userController.findAll.bind(userController));
    router.post('/', userController.create.bind(userController));
    router.put('/:id', userController.update.bind(userController));
    router.patch('/:id', userController.patch.bind(userController));
    router.delete('/:id', userController.delete.bind(userController));

    return router;
}