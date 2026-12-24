import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { AppError } from '../domain/errors/AppError.js';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';

const nameSchema = z
    .string({ error: 'Insira um nome válido.' })
    .trim()
    .min(3, { error: 'O nome deve ter pelo menos 3 caracteres.' })
    .max(100, { error: 'O nome deve ter no máximo 100 caracteres.' });

const emailSchema = z
    .string({ error: 'Insira um e-mail válido' })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Insira um e-mail válido' }));

const passwordSchema = z
    .string({ error: 'Insira uma senha válida' })
    .min(8, { error: 'A senha deve ter pelo menos 8 caracteres.' })
    .max(72, { error: 'A senha deve ter no máximo 72 caracteres' });

const registerSchema = z.object(
    {
        name: nameSchema,
        email: emailSchema,
        password: passwordSchema,
    },
    {
        error: 'Dados de cadastro inválidos.'
    }
);

//schema proprio para o login
const loginSchema = z.object(
    {
        email: emailSchema,
        password: z
            .string({ error: 'Insira sua senha.' })
            .min(1, { error: 'Insira sua senha.' }),
    },
    { error: 'Dados de login inválidos.' },
);

export default class AuthService {
    #userModel;
    #revokedTokenModel;

    //Recebe o model através de injeção de dependencia
    constructor(userModel, revokedTokenModel) {
        this.#userModel = userModel;
        this.#revokedTokenModel = revokedTokenModel;
    }

    //Executa a validação com Zod e converte a primeira falha em `AppError`.
    #parse(schema, data, defaultCode = 'INVALID_REGISTER_DATA') {
        const result = schema.safeParse(data);

        if (!result.success) {
            const firstIssue = result.error.issues[0];
            const code = firstIssue?.params?.code ?? defaultCode;
            const message = firstIssue?.message ?? 'Dados inválidos.';

            throw new AppError(message, 400, code);
        }

        return result.data;
    }

    async login(data) {
        const { email, password } = this.#parse(loginSchema, data, 'INVALID_LOGIN_DATA');

        const user = await this.#userModel.findByEmailForAuthentication(email);

        const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

        if (!passwordMatches) {
            throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
        }
        
        const token = jwt.sign(
            { sub: String(user.id) },
            process.env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: '1h', jwtid: randomUUID() },
        )

        return {
            token, 
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            },
        };

    }

    async register(data) {
        const { name, email, password } = this.#parse(registerSchema, data, 'INVALID_REGISTER_DATA');

        const passwordHash = await bcrypt.hash(password,10);

        const result = await this.#userModel.insert({ name, email, passwordHash });

        return result;

    }

    async logout(token) {
        if (!token?.jti || typeof token?.exp !== 'number') {
            throw new AppError('Token inválido ou não informado.', 401, 'TOKEN_INVALID');
        }

        const { jti, exp } = token;

        await this.#revokedTokenModel.insert(jti,new Date(exp * 1000))
    }
}