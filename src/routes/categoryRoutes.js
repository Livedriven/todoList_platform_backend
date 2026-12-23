import { Router } from 'express';

export function createTaskRoutes(categoryController,authMiddleware) {
    const router = Router();

    router.use(authMiddleware);

    router.get('/:id', categoryController.findById.bind(categoryController));
    router.get('/', categoryController.findAll.bind(categoryController));
    router.post('/', categoryController.create.bind(categoryController));
    router.put('/:id', categoryController.update.bind(categoryController));
    router.patch('/:id', categoryController.patch.bind(categoryController));
    router.delete('/:id', categoryController.delete.bind(categoryController));

    return router;
}