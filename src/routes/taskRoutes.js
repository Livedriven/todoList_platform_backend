import { Router } from 'express';

export function createTaskRoutes(taskController,authMiddleware) {
    const router = Router();

    router.use(authMiddleware);


    router.get('/:id', taskController.findById.bind(taskController));
    router.get('/', taskController.findAll.bind(taskController));
    router.post('/', taskController.create.bind(taskController));
    router.put('/:id', taskController.update.bind(taskController));
    router.patch('/:id', taskController.patch.bind(taskController));
    router.delete('/:id', taskController.delete.bind(taskController));

    return router;
}