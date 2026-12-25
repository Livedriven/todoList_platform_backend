import { AppError } from '../domain/errors/AppError.js';

export function notFoundMiddleware(req, res, next) {
    return next(
        new AppError(`Rota ${req.method} ${req.originalUrl} não encontrada.`, 404, 'ROUTE_NOT_FOUND')
    );
}
