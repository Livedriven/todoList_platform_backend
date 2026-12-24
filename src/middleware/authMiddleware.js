import jwt from 'jsonwebtoken';
import { AppError } from '../domain/errors/AppError.js';


export function createAuthMiddleware(revokedTokenModel) {
    return async function authMiddleware(req, _res, next) {
        const parts = req.headers.authorization?.split(' ') ?? [];

        if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
            throw new AppError('Token não informado', 401, 'TOKEN_MISSING');
        }

        const token = parts[1];

        let payload;

        try {
            payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        } catch {
            throw new AppError('Token inválido ou expirado.', 401, 'TOKEN_INVALID');
        }

        //Verifica se o token já foi revogado
        if (!payload.jti || await revokedTokenModel.exists(payload.jti)) {
            throw new AppError('Token inválido ou expirado.', 401, 'TOKEN_INVALID');
        }

        req.userId = Number(payload.sub);
        req.token = { jti: payload.jti, exp: payload.exp };

        next();
    }
}

