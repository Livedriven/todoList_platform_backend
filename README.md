# To-Do List Platform — Backend

API RESTful para gerenciamento de tarefas (To-Do List) construída com **Node.js**, **Express 5**, **MySQL 8.0+**, **JWT**, **bcrypt** e **Zod**. O projeto utiliza arquitetura em camadas com injeção de dependência, autenticação via token Bearer com revogação (*blacklist*) e *stored procedures* no banco de dados.

---

## Sumário

- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura e funcionamento](#arquitetura-e-funcionamento)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Banco de dados](#banco-de-dados)
- [Como executar](#como-executar)
- [Documentação da API](#documentação-da-api)
- [Autenticação](#autenticação)
- [Endpoints da API](#endpoints-da-api)
  - [Health Check](#health-check)
  - [Auth (`/api/auth`)](#auth-apiauth)
  - [Users (`/api/users`)](#users-apiusers)
  - [Categories (`/api/categories`)](#categories-apicategories)
  - [Tasks (`/api/tasks`)](#tasks-apitasks)
- [Validações e regras de domínio](#validações-e-regras-de-domínio)
- [Tratamento de erros](#tratamento-de-erros)
- [Scripts disponíveis](#scripts-disponíveis)
- [Observações](#observações)
- [Autor e licença](#autor-e-licença)

---

## Tecnologias utilizadas

| Tecnologia | Versão (`package.json`) | Finalidade |
| --- | --- | --- |
| **Node.js** | ES Modules (`"type": "module"`) | Runtime JavaScript |
| **Express** | `^5.3.0` | Servidor HTTP e roteamento (propagação automática de erros em funções `async`) |
| **MySQL / mysql2** | `^3.24.6` | Persistência com pool de conexões (`mysql2/promise`) e *stored procedures* |
| **jsonwebtoken** | `^9.0.3` | Geração e verificação de tokens JWT (`HS256`) |
| **bcrypt** | `^6.0.0` | Hash e comparação segura de senhas (custo `10`) |
| **Zod** | `^4.6.7` | Validação e coerção dos dados de entrada na camada de serviço |
| **dotenv** | `^18.0.10` | Carregamento de variáveis de ambiente via `.env` |
| **Nodemon** | `^3.1.14` (dev) | Reinício automático em desenvolvimento |
| **ESLint** | `^10.14.0` (dev) | Análise estática e padronização de código |
| **OpenAPI / Swagger UI** | OpenAPI 3.0.4, `swagger-ui-express` `^5.0.1` | Especificação e interface interativa da API |

---

## Arquitetura e funcionamento

O projeto segue uma arquitetura em camadas com **injeção de dependência**, montada em `src/bootstrap/bootstrap.js`:

```text
Requisição HTTP
   │
   ▼
Routes (src/routes/)
   │  Agrupa endpoints sob /api e aplica authMiddleware nas rotas protegidas
   ▼
Auth Middleware (src/middleware/authMiddleware.js)   [rotas protegidas]
   │  Valida Bearer JWT (HS256), checa revogação em revoked_tokens
   │  e injeta req.userId e req.token ({ jti, exp })
   ▼
Controller (src/controller/)
   │  Extrai params/query/body/userId, chama o service e serializa com #toResponse()
   ▼
Service (src/service/)
   │  Valida entradas com Zod, aplica regras de negócio e posse de recursos
   ▼
Domain (src/domain/)
   │  Entidades com campos privados e setters validadores, Enums e AppError
   ▼
Model (src/model/)
   │  Executa queries SQL e stored procedures no MySQL via pool
   ▼
MySQL (src/database/pool.js)

Middlewares finais (src/middleware/):
  • notFoundMiddleware  -> transforma rotas inexistentes em AppError (404)
  • errorMiddleware     -> centraliza e padroniza todas as respostas de erro
```

### Fluxo de inicialização

1. `src/index.js` importa `app` de `src/bootstrap/bootstrap.js` e inicia o servidor na porta **`3000`**.
2. `src/bootstrap/bootstrap.js`:
   - Configura `express.json()`.
   - Disponibiliza a documentação em `/docs` e a especificação em `/openapi.yaml`.
   - Instancia os models (`UserModel`, `RevokedTokenModel`, `CategoryModel`, `TaskModel`), services (`AuthService`, `UserService`, `CategoryService`, `TaskService`) e controllers (`AuthController`, `UserController`, `CategoryController`, `TaskController`, `HealthController`).
   - Cria o `authMiddleware` com `revokedTokenModel`.
   - Monta todas as rotas via `createRoutes(controllers, authMiddleware)` sob o prefixo **`/api`**.
   - Registra `notFoundMiddleware` e `errorMiddleware` ao final da cadeia.

---

## Estrutura de pastas

```text
todolist_platform_backend/
├── .env.example
├── eslint.config.js
├── openapi.yaml                         # Especificação OpenAPI
├── package.json
└── src/
    ├── index.js                         # Ponto de entrada (porta 3000)
    ├── bootstrap/
    │   └── bootstrap.js                 # Montagem do Express, DI e middlewares
    ├── routes/
    │   ├── routes.js                    # Agregador de rotas (/health, /auth, /users, /categories, /tasks)
    │   ├── authRoutes.js                # Login, cadastro e logout
    │   ├── userRoutes.js                # Perfil do usuário autenticado (/me)
    │   ├── categoryRoutes.js            # CRUD de categorias
    │   └── taskRoutes.js                # CRUD de tarefas
    ├── controller/
    │   ├── HeathController.js           # Health check do banco (SELECT 1)
    │   ├── AuthController.js            # Login, register, logout
    │   ├── UserController.js            # findMe, updateMe, deleteMe
    │   ├── CategoryController.js        # findAll, findById, create, update, delete
    │   └── TaskController.js            # findAll, findById, create, update, patch, delete
    ├── service/
    │   ├── AuthService.js               # Validação Zod, bcrypt, JWT e revogação
    │   ├── UserService.js               # Regras de perfil, troca de senha e exclusão
    │   ├── CategoryService.js           # Validação e posse de categorias
    │   └── TaskService.js               # Validação, filtros e posse de tarefas/categorias
    ├── model/
    │   ├── UserModel.js                 # Queries e procedures de usuários
    │   ├── RevokedTokenModel.js         # Blacklist de tokens revogados (jti)
    │   ├── CategoryModel.js             # Queries e procedures de categorias
    │   └── TaskModel.js                 # Queries e procedures de tarefas
    ├── domain/
    │   ├── entities/
    │   │   ├── User.js                  # Entidade User com validação de nome e e-mail
    │   │   ├── Category.js              # Entidade Category com validação de userId e nome
    │   │   └── Task.js                  # Entidade Task com validação de campos e enums
    │   ├── enums/
    │   │   ├── TaskPriority.js          # low | medium | high
    │   │   └── TaskStatus.js            # pending | in_progress | completed
    │   └── errors/
    │       └── AppError.js              # Classe base para erros operacionais
    ├── middleware/
    │   ├── authMiddleware.js            # Validação de JWT e checagem de revogação
    │   ├── notFoundMiddleware.js        # Handler para rotas não encontradas (404)
    │   └── errorMiddleware.js           # Handler global de erros (AppError, JSON, MySQL)
    └── database/
        ├── pool.js                      # Pool de conexões mysql2/promise
        ├── Todo_list_model_physical.txt # DDL das tabelas (MySQL 8.0+)
        └── Model_Physical_TodoList_Procedures.txt # Stored procedures
```

---

## Pré-requisitos

- **Node.js** compatível com o ESLint 10 (`^20.19.0`, `^22.13.0` ou `>=24`)
- **MySQL** 8.0+ (InnoDB)
- **npm**

---

## Configuração do ambiente

1. Instale as dependências:

```bash
npm install
```

2. Crie o arquivo `.env` na raiz do projeto com base no `.env.example`:

```bash
cp .env.example .env
```

No Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

3. Preencha as variáveis de ambiente:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=seu_usuario
DB_NAME=todo_list
DB_PASSWORD=sua_senha
JWT_SECRET=uma_chave_secreta_forte_e_aleatoria
```

> Caso `DB_PORT` não seja informado, `src/database/pool.js` usa `3306` como padrão. O pool é configurado com `waitForConnections: true`, `connectionLimit: 10` e `queueLimit: 0`.  
> `JWT_SECRET` é obrigatório para assinar e verificar os tokens JWT.

---

## Banco de dados

Execute os scripts em `src/database/` **nesta ordem** no MySQL 8.0+:

1. **`Todo_list_model_physical.txt`** — cria o banco `todo_list` (`utf8mb4` / `utf8mb4_unicode_ci`) e as tabelas:
   - `users` (`id`, `name`, `email` único, `password_hash`)
   - `categories` (`id`, `user_id` FK → `users`, `name`, `created_at`; `UNIQUE (user_id, name)`; `ON DELETE CASCADE`)
   - `tasks` (`id`, `user_id` FK → `users`, `category_id` FK opcional → `categories`, `title`, `content`, `priority`, `status`, `created_at`)
   - `audit` (`id`, `table_name`, `record_id`, `user_id` FK `ON DELETE SET NULL`, `action`, `created_at`, `old_data` JSON, `new_data` JSON)
   - `revoked_tokens` (`jti` CHAR(36) PK, `expires_at` DATETIME)
   - Índices em `tasks` e `audit` para consultas por usuário, categoria, status e data.

2. **`Model_Physical_TodoList_Procedures.txt`** — cria as *stored procedures*:
   - Usuários: `sp_usuarios_inserir`, `sp_usuarios_atualizar`, `sp_usuarios_deletar`
   - Categorias: `sp_categorias_inserir`, `sp_categorias_atualizar`, `sp_categorias_deletar`
   - Tarefas: `sp_tarefas_inserir`, `sp_tarefas_atualizar`, `sp_tarefas_deletar`

---

## Como executar

Modo desenvolvimento (com `nodemon`):

```bash
npm run dev
```

Modo produção:

```bash
npm start
```

Quando iniciado corretamente:

```text
servidor rodando na porta 3000
```

URL base: **`http://localhost:3000/api`**

---

## Documentação da API

Com o servidor em execução, abra [Swagger UI](http://localhost:3000/docs) no navegador. A interface apresenta os endpoints, parâmetros, corpos de requisição e exemplos de respostas de sucesso e erro.

A especificação está em [`openapi.yaml`](./openapi.yaml) e também pode ser acessada em [http://localhost:3000/openapi.yaml](http://localhost:3000/openapi.yaml). Ao editar o arquivo, recarregue a página do Swagger UI para visualizar as alterações.

---

## Autenticação

As rotas protegidas exigem o header `Authorization` no formato Bearer:

```http
Authorization: Bearer <seu_token_jwt>
```

- O token é assinado com `HS256`, expira em **`1h`** e contém:
  - `sub`: ID do usuário (string)
  - `jti`: identificador único (`crypto.randomUUID()`)
- No **logout** (`POST /api/auth/logout`) ou na **exclusão da conta** (`DELETE /api/users/me`), o `jti` do token é gravado na tabela `revoked_tokens` com sua data de expiração.
- O `authMiddleware` rejeita tokens ausentes (`TOKEN_MISSING`), inválidos/expirados ou já revogados (`TOKEN_INVALID`) com HTTP `401`.
- O `userId` utilizado pelas rotas de `users`, `categories` e `tasks` vem **sempre do token JWT** (`req.userId`), garantindo isolamento entre usuários.

---

## Endpoints da API

### Health Check

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Não | Executa `SELECT 1` no banco |

- **200 OK**: `{ "status": "healthy", "database": "connected" }`
- **503 Service Unavailable**: `{ "status": "unhealthy", "database": "disconnected" }`

---

### Auth (`/api/auth`)

| Método | Rota | Auth | Status | Descrição |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Não | `201` | Cadastra um novo usuário |
| `POST` | `/api/auth/login` | Não | `200` | Autentica e retorna o JWT + dados do usuário |
| `POST` | `/api/auth/logout` | Sim | `204` | Revoga o token atual |

**Exemplo — `POST /api/auth/register`:**

```json
{
  "name": "Maria Silva",
  "email": "maria@email.com",
  "password": "umaSenhaSegura123"
}
```

Resposta (`201`):

```json
{
  "id": 1,
  "name": "Maria Silva",
  "email": "maria@email.com"
}
```

**Exemplo — `POST /api/auth/login`:**

```json
{
  "email": "maria@email.com",
  "password": "umaSenhaSegura123"
}
```

Resposta (`200`):

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Maria Silva",
    "email": "maria@email.com"
  }
}
```

---

### Users (`/api/users`)

Todas as rotas exigem autenticação.

| Método | Rota | Status | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | `200` | Retorna os dados do usuário autenticado |
| `PATCH` | `/api/users/me` | `200` | Atualiza `name`, `email` e/ou `password` (ao menos um campo) |
| `DELETE` | `/api/users/me` | `200` | Exclui a conta do usuário autenticado e revoga o token atual |

**Exemplo — `PATCH /api/users/me`:**

```json
{
  "name": "Maria S. Silva",
  "password": "novaSenhaSegura456"
}
```

*(Ao excluir o usuário, suas categorias e tarefas são removidas por `ON DELETE CASCADE`; registros em `audit` mantêm o log com `user_id = NULL`.)*

---

### Categories (`/api/categories`)

Todas as rotas exigem autenticação e validam a posse do recurso pelo usuário do token.

| Método | Rota | Status | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | `200` | Lista todas as categorias do usuário autenticado |
| `GET` | `/api/categories/:id` | `200` | Busca uma categoria pelo ID |
| `POST` | `/api/categories` | `201` | Cria uma nova categoria |
| `PUT` | `/api/categories/:id` | `200` | Atualiza o nome de uma categoria |
| `DELETE` | `/api/categories/:id` | `200` | Exclui uma categoria (`tasks.category_id` vira `NULL`) |

**Exemplo — `POST /api/categories`:**

```json
{
  "category": "Estudos"
}
```

Resposta (`201`):

```json
{
  "id": 1,
  "userId": 1,
  "category": "Estudos",
  "createdAt": "2026-12-26T22:00:00.000Z"
}
```

---

### Tasks (`/api/tasks`)

Todas as rotas exigem autenticação e validam a posse tanto da tarefa quanto da categoria informada.

| Método | Rota | Status | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | `200` | Lista tarefas do usuário (aceita filtro opcional `?categoryId=<id>`) |
| `GET` | `/api/tasks/:id` | `200` | Busca uma tarefa pelo ID |
| `POST` | `/api/tasks` | `201` | Cria uma nova tarefa |
| `PUT` | `/api/tasks/:id` | `200` | Atualiza uma tarefa |
| `PATCH` | `/api/tasks/:id` | `200` | Atualiza parcialmente uma tarefa |
| `DELETE` | `/api/tasks/:id` | `200` | Remove uma tarefa |

**Exemplo — `POST /api/tasks`:**

```json
{
  "categoryId": 1,
  "title": "Estudar Express 5",
  "content": "Revisar tratamento automático de erros em rotas async",
  "priority": "high",
  "status": "pending"
}
```

- `categoryId` é opcional (aceita `null` ou omitido). Se informado, precisa pertencer ao usuário autenticado.
- `status` é opcional e assume `"pending"` por padrão.

Resposta (`201`):

```json
{
  "id": 1,
  "userId": 1,
  "categoryId": 1,
  "title": "Estudar Express 5",
  "content": "Revisar tratamento automático de erros em rotas async",
  "priority": "high",
  "status": "pending",
  "createdAt": "2026-12-26T22:05:00.000Z"
}
```

**Exemplo — `PATCH /api/tasks/:id`:**

```json
{
  "status": "in_progress",
  "priority": "medium"
}
```

---

## Validações e regras de domínio

A validação ocorre com **Zod** nos services e é reforçada pelos setters das entidades em `src/domain/entities/` (com campos privados `#...`).

- **Auth / User**
  - `name`: string (`trim`), entre `3` e `100` caracteres no Zod (`200` na entidade/banco).
  - `email`: string (`trim` + `toLowerCase`), formato de e-mail válido, máximo `255` caracteres.
  - `password`: entre `8` e `72` caracteres (no cadastro/atualização). No login, exige string não vazia.
- **Category**
  - `category`: string não vazia (`trim`), máximo `150` caracteres. Única por usuário (`UNIQUE (user_id, name)`).
- **Task**
  - `categoryId`: opcional/anulável; quando informado, inteiro positivo pertencente ao usuário.
  - `title`: string não vazia (`trim`), máximo `200` caracteres.
  - `content`: string não vazia (`trim`).
  - `priority`: enum `"low"`, `"medium"` ou `"high"`.
  - `status`: enum `"pending"`, `"in_progress"` ou `"completed"` (padrão: `"pending"`).
- **Atualizações (`PUT` / `PATCH`)**
  - Exigem ao menos um campo válido no body (`EMPTY_UPDATE_DATA`).
- **IDs (`id`, `userId`, `categoryId`)**
  - Inteiros positivos (rejeitam `""`, `null` quando não anulável e booleanos).

### Enums disponíveis

| Enum | Arquivo | Valores |
| --- | --- | --- |
| `TaskPriority` | `src/domain/enums/TaskPriority.js` | `"low"`, `"medium"`, `"high"` |
| `TaskStatus` | `src/domain/enums/TaskStatus.js` | `"pending"`, `"in_progress"`, `"completed"` |

---

## Tratamento de erros

Todas as respostas de erro passam por `src/middleware/errorMiddleware.js` e seguem o formato:

```json
{
  "code": "CODIGO_DO_ERRO",
  "message": "Descrição legível do erro."
}
```

| Origem / Código | HTTP | `code` retornado |
| --- | --- | --- |
| `AppError` (Auth, Service, Domain) | `err.statusCode` | `err.code` (ex.: `TOKEN_MISSING`, `TOKEN_INVALID`, `INVALID_CREDENTIALS`, `USER_NOT_FOUND`, `CATEGORY_NOT_FOUND`, `TASK_NOT_FOUND`, `EMPTY_UPDATE_DATA`) |
| Rota inexistente (`notFoundMiddleware`) | `404` | `ROUTE_NOT_FOUND` |
| JSON malformado (`SyntaxError`) | `400` | `INVALID_JSON` |
| MySQL `ER_DUP_ENTRY` | `409` | `CONFLICT` |
| MySQL `ER_SIGNAL_EXCEPTION` (`SIGNAL` das procedures) | `404` ou `400` | `NOT_FOUND` (quando mensagem contém `"não encontrad"`) ou `BUSINESS_RULE_VIOLATION` |
| MySQL `ER_NO_REFERENCED_ROW_2` | `400` | `INVALID_REFERENCE` |
| MySQL `ER_ROW_IS_REFERENCED_2` | `409` | `RESOURCE_IN_USE` |
| MySQL `ER_DATA_TOO_LONG` | `400` | `DATA_TOO_LONG` |
| MySQL `ER_TRUNCATED_WRONG_VALUE*` / `ER_INCORRECT_TYPE` | `400` | `INVALID_FORMAT` |
| Erro não tratado (fallback) | `500` | `INTERNAL_SERVER_ERROR` |

---

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com `nodemon src/index.js` |
| `npm start` | Inicia o servidor com `node src/index.js` |
| `npm test` | Executa `node --test` para descobrir e executar testes |
| `npx eslint src` | Executa o ESLint nos arquivos de `src/` |

---

## Observações

- O script de testes usa o runner nativo do Node.js. No momento, não há arquivos de teste na pasta `test/`.
- `Dockerfile` e `docker-compose.yml` estão vazios e ainda precisam de configuração para uso com Docker.
- A tabela `audit` está criada no modelo físico do banco, pronta para uso futuro em logs/auditoria.
- Os arquivos de controle mantêm o nome `src/controller/HeathController.js` (grafia original do repositório).

---

## Autor e licença

- **Autor:** Richard
- **Licença:** ISC
