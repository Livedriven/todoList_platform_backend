import { z } from "zod";
import Category from '../domain/entities/Category.js';
import { AppError } from "../domain/errors/AppError.js";

const createPositiveIdSchema = (fieldName) =>
    z.preprocess(
        (value) => (value === '' || value === null || typeof value === 'boolean' ? undefined : value),
        z.coerce
            .number({ error: `${fieldName} inválido.` })
            .int({ error: `${fieldName} inválido.` })
            .positive({ error: `${fieldName} inválido.` }),
    );

const userIdSchema = createPositiveIdSchema('ID do usuário');

const categoryIdSchema = createPositiveIdSchema('ID da categoria');

const categoryNameSchema = z
    .string({ error: 'Insira um nome de categoria válido!' })
    .trim()
    .min(1, { error: 'Insira um nome de categoria válido!' })
    .max(150, { error: 'O nome da categoria deve ter no máximo 150 caracteres.' });

const createCategorySchema = z.object(
    {
        category: categoryNameSchema
    },
    { error: 'Dados da categoria inválidos.' },
);

const updateCategorySchema = z
    .object(
        {
            category: categoryNameSchema.optional(),
        },
        { error: 'Dados de atualização inválidos.' },
    )
    .refine(
        (data) => Object.values(data).some((value) => value !== undefined),
        {
            error: 'Informe ao menos um campo válido para atualizar.',
            params: { code: 'EMPTY_UPDATE_DATA' },
        },
    );

export default class CategoryService {
    #model

    constructor(model) {
        this.#model = model;
    }

    //Executa a validação com Zod e converte a primeira falha em `AppError`.
    #parse(schema, data, defaultCode = 'INVALID_CATEGORY_DATA') {
        const result = schema.safeParse(data);

        if (!result.success) {
            const firstIssue = result.error.issues[0];
            const code = firstIssue?.params?.code ?? defaultCode;
            const message = firstIssue?.message ?? 'Dados da categoria inválidos.';

            throw new AppError(message, 400, code);
        }

        return result.data;
    }

    async findAll(userId) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        return this.#model.findAll(parsedUserId);
    }

    async findById(id, userId) {
        const parsedId = this.#parse(categoryIdSchema, id, 'INVALID_CATEGORY_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        const category = await this.#model.findById(parsedId);

        if (!category || category.getUserId() !== parsedUserId) {
            throw new AppError('Categoria não encontrada.', 404, 'CATEGORY_NOT_FOUND');
        }

        return category;
    }

    async create(data, userId) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');
        const parsedData = this.#parse(createCategorySchema, data, 'INVALID_CATEGORY_DATA');

        const category = new Category({
            userId: parsedUserId,
            category: parsedData.category
        });

        const createdCategory = await this.#model.insert({
            userId: category.getUserId(),
            category: category.getCategory()
        })

        if (!createdCategory) {
            throw new AppError('Não foi possível criar a categoria.', 500, 'CATEGORY_CREATE_FAILED');
        }

        return createdCategory;
    }

    async update(id, userId, data) {
        const parsedId = this.#parse(categoryIdSchema, id, 'INVALID_CATEGORY_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');
        const parsedData = this.#parse(updateCategorySchema, data, 'INVALID_CATEGORY_DATA');

        // Busca a categoria atual e valida se pertence ao usuário autenticado
        const existingCategory = await this.findById(parsedId, parsedUserId)

        if (parsedData.category !== undefined) existingCategory.setCategory(parsedData.category);

        const updatedCategory = await this.#model.update(parsedId, {
            userId: parsedUserId,
            category: parsedData.category
        });

        if (!updatedCategory) {
            throw new AppError('Não foi possível atualizar a categoria.', 500, 'CATEGORY_UPDATE_FAILED');
        }

        return updatedCategory;
    }

    async delete(id, userId) {
        const parsedId = this.#parse(categoryIdSchema, id, 'INVALID_CATEGORY_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        const existingCategory = await this.findById(parsedId, parsedUserId)

        const deletedCategory= await this.#model.delete(parsedId,parsedUserId);

        return deletedCategory ?? existingCategory;
    }
}