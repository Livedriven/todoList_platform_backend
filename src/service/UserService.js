import z from "zod";
import { AppError } from "../domain/errors/AppError.js";
import bcrypt from 'bcrypt';

const createPositiveIdSchema = (fieldName) =>
    z.preprocess(
        (value) => (value === '' || value === null || typeof value === 'boolean' ? undefined : value),
        z.coerce
            .number({ error: `${fieldName} inválido.` })
            .int({ error: `${fieldName} inválido.` })
            .positive({ error: `${fieldName} inválido.` }),
    );

const userIdSchema = createPositiveIdSchema('ID do usuário');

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

const updateSchema = z.object(
    {
        name: nameSchema.optional(),
        email: emailSchema.optional(),
        password: passwordSchema.optional(),
    },
    {
        error: 'Dados inválidos.'
    }
).refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
        error: 'Informe ao menos um campo válido para atualizar.',
        params: { code: 'EMPTY_UPDATE_DATA' },
    },
);


export default class UserService {
    #model;
    #revokedTokenModel;

    constructor(model, revokedTokenModel = null) {
        this.#model = model;
        this.#revokedTokenModel = revokedTokenModel;
    }

    //Executa a validação com Zod e converte a primeira falha em `AppError`.
    #parse(schema, data, defaultCode = 'INVALID_USER_DATA') {
        const result = schema.safeParse(data);

        if (!result.success) {
            const firstIssue = result.error.issues[0];
            const code = firstIssue?.params?.code ?? defaultCode;
            const message = firstIssue?.message ?? 'Dados de usuário inválidos.';

            throw new AppError(message, 400, code);
        }

        return result.data;
    }

    async findMe(userId) {
        const parsedUserId = this.#parse(userIdSchema, userId, "INVALID_USER_ID");

        const user = await this.#model.findById(parsedUserId);

        if (!user) {
            throw new AppError('Usuário não encontrado', 404, 'USER_NOT_FOUND');
        }

        return user;
    }

    async updateMe(userId, data) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');
        const parsedData = this.#parse(updateSchema, data, 'INVALID_UPDATE_DATA');

        const existingUser = await this.findMe(parsedUserId);

        if (parsedData.email !== undefined) {
            existingUser.setEmail(parsedData.email);
        }
        if (parsedData.name !== undefined) {
            existingUser.setName(parsedData.name);
        }

        const payload = {
            id: existingUser.getId(),
            name: existingUser.getName(),
            email: existingUser.getEmail(),
        };

        if (parsedData.password !== undefined) {
            const passwordHash = await bcrypt.hash(parsedData.password, 10);
            return await this.#model.updatePassword({ ...payload, passwordHash });
        }

        return await this.#model.update(payload);
    }

    async deleteMe(userId, token) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        const existingUser = await this.findMe(parsedUserId);

        const deletedUser = await this.#model.delete(parsedUserId);

        if (this.#revokedTokenModel && token?.jti && typeof token?.exp === 'number') {
            await this.#revokedTokenModel.insert(token.jti, new Date(token.exp * 1000));
        }

        return deletedUser ?? existingUser;
    }
}