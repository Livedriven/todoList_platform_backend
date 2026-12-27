import { z } from 'zod';
import Task from '../domain/entities/Task.js';
import { TaskPriority } from '../domain/enums/TaskPriority.js';
import { TaskStatus } from '../domain/enums/TaskStatus.js';
import { AppError } from '../domain/errors/AppError.js';

const createPositiveIdSchema = (fieldName) =>
    z.preprocess(
        (value) => (value === '' || value === null || typeof value === 'boolean' ? undefined : value),
        z.coerce
            .number({ error: `${fieldName} inválido.` })
            .int({ error: `${fieldName} inválido.` })
            .positive({ error: `${fieldName} inválido.` }),
    );

const userIdSchema = createPositiveIdSchema('ID do usuário');
const taskIdSchema = createPositiveIdSchema('ID da tarefa');

const categoryIdSchema = z.preprocess(
    (value) => {
        if (value === undefined || value === null) return value;
        if (value === '' || typeof value === 'boolean') return Number.NaN;
        return value;
    },
    z.coerce
        .number({ error: 'ID da categoria inválido.' })
        .int({ error: 'ID da categoria inválido.' })
        .positive({ error: 'ID da categoria inválido.' })
        .nullable()
        .optional(),
);

const titleSchema = z
    .string({ error: 'Insira um título válido!' })
    .trim()
    .min(1, { error: 'Insira um título válido!' })
    .max(200, { error: 'O título deve ter no máximo 200 caracteres.' });

const contentSchema = z
    .string({ error: 'Insira um conteúdo válido!' })
    .trim()
    .min(1, { error: 'Insira um conteúdo válido!' });

const priorityValues = Object.values(TaskPriority);
const prioritySchema = z.enum(priorityValues, {
    error: `Prioridade inválida. Valores aceitos: ${priorityValues.join(', ')}.`,
});

const statusValues = Object.values(TaskStatus);
const statusSchema = z.enum(statusValues, {
    error: `Status da tarefa inválido. Valores aceitos: ${statusValues.join(', ')}.`,
});

const createTaskSchema = z.object(
    {
        categoryId: categoryIdSchema.transform((value) => value ?? null),
        title: titleSchema,
        content: contentSchema,
        priority: prioritySchema,
        status: statusSchema.default(TaskStatus.PENDING),
    },
    { error: 'Dados da tarefa inválidos.' },
);

const updateTaskSchema = z
    .object(
        {
            categoryId: categoryIdSchema,
            title: titleSchema.optional(),
            content: contentSchema.optional(),
            priority: prioritySchema.optional(),
            status: statusSchema.optional(),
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

/**
 * Camada de serviço responsável pelas regras de negócio e orquestração
 * das operações de tarefas (Task).
 *
 * Os dados de entrada são validados com Zod antes de serem repassados
 * à entidade de domínio `Task` e ao model.
 *
 * Erros esperados são lançados como `AppError` (tanto pela service quanto
 * pela entidade `Task`) e tratados automaticamente no `errorMiddleware`
 * pelo Express 5. Erros do MySQL seguem propagados para mapeamento no middleware.
 */
export default class TaskService {
    #model;
    #categoryModel

    //Recebe a instância do model por injeção de dependência.
    constructor(model,categoryModel) {
        this.#model = model;
        this.#categoryModel = categoryModel;
    }

    //Executa a validação com Zod e converte a primeira falha em `AppError`.
    #parse(schema, data, defaultCode = 'INVALID_TASK_DATA') {
        const result = schema.safeParse(data);

        if (!result.success) {
            const firstIssue = result.error.issues[0];
            const code = firstIssue?.params?.code ?? defaultCode;
            const message = firstIssue?.message ?? 'Dados da tarefa inválidos.';

            throw new AppError(message, 400, code);
        }

        return result.data;
    }

    async #assertCategoryOwner(categoryId, userId) {
        const parsedCategoryId = this.#parse(categoryIdSchema, categoryId, "INVALID_CATEGORY_ID");

        const category = await this.#categoryModel.findById(parsedCategoryId);

        if (!category || category.getUserId() !== userId) {
            throw new AppError('Categoria não encontrada.', 404, 'CATEGORY_NOT_FOUND');
        }
    }

    //Lista todas as tarefas pertencentes a um usuário.
    async findAll(userId, filters = {}) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        if (filters.categoryId !== undefined) {
            const parsedCategoryId = this.#parse(categoryIdSchema, filters.categoryId, 'INVALID_CATEGORY_ID');
            
            await this.#assertCategoryOwner(parsedCategoryId, parsedUserId);

            return this.#model.findByCategoryId(parsedUserId, parsedCategoryId);
        }

        return this.#model.findAll(parsedUserId);
    }

    //Busca uma tarefa específica pelo seu ID garantindo que pertence ao usuário autenticado.
    //Lança `AppError (404)` caso a tarefa não exista ou pertença a outro usuário.
    async findById(id, userId) {
        const parsedId = this.#parse(taskIdSchema, id, 'INVALID_TASK_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        const task = await this.#model.findById(parsedId);

        if (!task || task.getUserId() !== parsedUserId) {
            throw new AppError('Tarefa não encontrada.', 404, 'TASK_NOT_FOUND');
        }

        return task;
    }

    //Cria uma nova tarefa usando o `userId` do token JWT (qualquer `userId` no body é ignorado).
    async create(data, userId) {
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');
        const parsedData = this.#parse(createTaskSchema, data, 'INVALID_TASK_DATA');

        if (parsedData.categoryId !== null) {
            await this.#assertCategoryOwner(parsedData.categoryId, parsedUserId);
        }

        const task = new Task({
            userId: parsedUserId,
            categoryId: parsedData.categoryId,
            title: parsedData.title,
            content: parsedData.content,
            priority: parsedData.priority,
            status: parsedData.status,
        });

        const createdTask = await this.#model.insert({
            userId: task.getUserId(),
            categoryId: task.getCategoryId(),
            title: task.getTitle(),
            content: task.getContent(),
            priority: task.getPriority(),
            status: task.getStatus(),
        });

        if (!createdTask) {
            throw new AppError('Não foi possível criar a tarefa.', 500, 'TASK_CREATE_FAILED');
        }

        return createdTask;
    }

    //Atualiza uma tarefa existente (completa ou parcial) garantindo que pertence ao usuário do JWT.
    //Qualquer `userId` ou `id` enviado no body é ignorado pelo schema Zod.
    async update(id, userId, data) {
        const parsedId = this.#parse(taskIdSchema, id, 'INVALID_TASK_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');
        const parsedData = this.#parse(updateTaskSchema, data, 'INVALID_TASK_DATA');

        // Busca a tarefa atual e valida se pertence ao usuário autenticado
        const existingTask = await this.findById(parsedId,parsedUserId)

        if (parsedData.categoryId !== undefined) {
            if (parsedData.categoryId !== null) {
                await this.#assertCategoryOwner(parsedData.categoryId, parsedUserId);
            }
            existingTask.setCategoryId(parsedData.categoryId);
        }
        if (parsedData.title !== undefined) existingTask.setTitle(parsedData.title);
        if (parsedData.content !== undefined) existingTask.setContent(parsedData.content);
        if (parsedData.priority !== undefined) existingTask.setPriority(parsedData.priority);
        if (parsedData.status !== undefined) existingTask.setStatus(parsedData.status);


        const updatedTask = await this.#model.update(parsedId, {
            categoryId: existingTask.getCategoryId(),
            title: existingTask.getTitle(),
            content: existingTask.getContent(),
            priority: existingTask.getPriority(),
            status: existingTask.getStatus(),
        });

        if (!updatedTask) {
            throw new AppError('Não foi possível atualizar a tarefa.', 500, 'TASK_UPDATE_FAILED');
        }

        return updatedTask;
    }

    //Remove uma tarefa existente pelo seu ID garantindo que pertence ao usuário autenticado.
    //Lança `AppError (404)` caso a tarefa não exista ou pertença a outro usuário.
    async delete(id, userId) {
        const parsedId = this.#parse(taskIdSchema, id, 'INVALID_TASK_ID');
        const parsedUserId = this.#parse(userIdSchema, userId, 'INVALID_USER_ID');

        const existingTask = await this.findById(parsedId, parsedUserId)

        const deletedTask = await this.#model.delete(parsedId,parsedUserId);

        return deletedTask ?? existingTask;
    }
}
