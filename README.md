# To-Do List Platform — Backend

API RESTful para gerenciamento de tarefas (To-Do List) construída com **Node.js**, **Express 5**, **MySQL 8.0+**, **Zod**, **bcrypt** e **JWT**, estruturada em camadas com injeção de dependência e uso de *stored procedures* no banco de dados.

> **Status do projeto:** Em desenvolvimento (MVP em construção). Os fluxos de **Autenticação (`Auth`)**, **Tarefas (`Task`)** e **Health Check (`Health`)** já estão conectados às rotas e middlewares; **Usuários (`User`)** e **Categorias (`Category`)** já têm rotas e models estruturados, com services/controllers em implementação.

---

## Sumário

- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Como o projeto funciona](#como-o-projeto-funciona)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Banco de dados](#banco-de-dados)
- [Como executar](#como-executar)
- [Endpoints da API](#endpoints-da-api)
- [Corpos JSON prontos para testes](#corpos-json-prontos-para-testes)
- [Validações e regras de domínio](#validações-e-regras-de-domínio)
- [Tratamento de erros](#tratamento-de-erros)
- [Status dos módulos e pontos em ajuste (WIP)](#status-dos-módulos-e-pontos-em-ajuste-wip)
- [Scripts disponíveis](#scripts-disponíveis)
- [Autor e licença](#autor-e-licença)

---

## Tecnologias utilizadas

| Tecnologia | Versão (`package.json`) | Finalidade |
| --- | --- | --- |
| **Node.js** | ES Modules (`"type": "module"`) | Runtime JavaScript |
| **Express** | `^5.3.0` | Servidor HTTP e roteamento (com propagação automática de erros em funções `async`) |
| **MySQL / mysql2** | `^3.24.6` | Persistência com pool de conexões (`mysql2/promise`) e *stored procedures* |
| **Zod** | `^4.6.7` | Validação, coerção e normalização dos dados de entrada na camada de serviço |
| **bcrypt** | `^6.0.0` | Hash e verificação de senhas |
| **jsonwebtoken** | `^9.0.3` | Geração e validação de tokens JWT (`HS256`) |
| **dotenv** | `^18.0.10` | Carregamento das variáveis de ambiente via `.env` |
| **Nodemon** | `^3.1.14` (dev) | Reinício automático em desenvolvimento |
| **ESLint** | `^10.14.0` (dev) | Padronização e análise estática (`eslint-config-trybe-backend`) |

---

## Como o projeto funciona

A aplicação segue uma arquitetura em camadas com **injeção de dependência**, montada em [`src/bootstrap/bootstrap.js`](src/bootstrap/bootstrap.js):

```text
Requisição HTTP
   │
   ▼
Routes (src/routes/)
   │  Agrupa rotas públicas (/health, /auth) e protegidas (/tasks, /users, /categories)
   ▼
authMiddleware (src/middleware/authMiddleware.js)  [apenas nas rotas protegidas]
   │  Valida header "Authorization: Bearer <token>", assinatura HS256 e revogação (revoked_tokens)
   │  Preenche req.userId (payload.sub) e req.token ({ jti, exp })
   ▼
Controller (src/controller/)
   │  Extrai params, body e req.userId e devolve a resposta HTTP
   ▼
Service (src/service/)
   │  Valida entradas com Zod, aplica regras de negócio e instancia entidades de domínio
   ▼
Domain (src/domain/)
   │  Entidades com campos privados (#), Enums e classe AppError
   ▼
Model (src/model/)
   │  Executa queries e stored procedures no MySQL via pool de conexões
   ▼
MySQL (src/database/pool.js)

Middlewares finais (src/middleware/):
  • notFoundMiddleware  -> transforma rotas inexistentes em AppError (404)
  • errorMiddleware     -> centraliza e padroniza todas as respostas de erro
```

### Fluxo de inicialização

1. [`src/index.js`](src/index.js) importa `app` de `src/bootstrap/bootstrap.js` e inicia o servidor na porta **`8000`**.
2. [`src/bootstrap/bootstrap.js`](src/bootstrap/bootstrap.js):
   - Cria a aplicação Express e registra `express.json()`.
   - Instancia os models (`UserModel`, `RevokedTokenModel`, `CategoryModel`, `TaskModel`), services (`AuthService`, `UserService`, `CategoryService`, `TaskService`) e controllers (`AuthController`, `UserController`, `CategoryController`, `TaskController`, `HealthController`).
   - Cria o `authMiddleware` com `RevokedTokenModel` e injeta tudo em `createRoutes(controllers, authMiddleware)`.
   - Monta todas as rotas sob o prefixo **`/api`**.
   - Registra `notFoundMiddleware` e `errorMiddleware` ao final da cadeia.

### Fluxo de autenticação e acesso às tarefas

1. **Cadastro (`POST /api/auth/register`):** valida `name`, `email` e `password` com Zod, gera o hash da senha com `bcrypt` (10 rounds) e persiste o usuário via `sp_usuarios_inserir`.
2. **Login (`POST /api/auth/login`):** valida `email` e `password`, busca o usuário com `password_hash`, compara a senha com `bcrypt.compare` e retorna um JWT assinado com `JWT_SECRET` (`HS256`, expiração de `1h`, `sub = String(user.id)`).
3. **Rotas protegidas (`/api/tasks`, `/api/users`, `/api/categories`):** o `authMiddleware` lê o token do header `Authorization: Bearer <token>`, verifica assinatura/expiração, checa se o `jti` existe na tabela `revoked_tokens` e define `req.userId`.
4. **Isolamento por usuário em tarefas:** as operações de `Task` usam **sempre** o `req.userId` extraído do JWT — qualquer `userId` enviado no corpo da requisição é ignorado. Quando `categoryId` é informado, a service também verifica se a categoria pertence ao usuário autenticado.

---

## Estrutura de pastas

```text
todolist_platform_backend/
├── .env.example
├── eslint.config.js
├── package.json
└── src/
    ├── index.js                                 # Ponto de entrada (porta 8000)
    ├── bootstrap/
    │   └── bootstrap.js                         # Montagem do Express, DI e middlewares
    ├── routes/
    │   ├── routes.js                            # Agregador (/health, /auth, /tasks, /users, /categories)
    │   ├── authRoutes.js                        # POST /login, POST /register
    │   ├── taskRoutes.js                        # CRUD de tarefas (protegido por authMiddleware)
    │   ├── userRoutes.js                        # GET /me, PATCH /me (protegido por authMiddleware)
    │   └── categoryRoutes.js                    # CRUD de categorias (protegido por authMiddleware)
    ├── controller/
    │   ├── HeathController.js                   # Health check do banco (SELECT 1)
    │   ├── AuthController.js                    # login, register, logout
    │   ├── TaskController.js                    # findAll, findById, create, update, patch, delete
    │   ├── UserController.js                    # findMe, updateMe
    │   └── CategoryController.js                # Esqueleto
    ├── service/
    │   ├── AuthService.js                       # Validação Zod, bcrypt, JWT e logout
    │   ├── TaskService.js                       # Validação Zod + regras de negócio e ownership
    │   ├── UserService.js                       # Esqueleto
    │   └── CategoryService.js                   # Esqueleto
    ├── model/
    │   ├── TaskModel.js                         # Queries e stored procedures de tarefas
    │   ├── UserModel.js                         # Queries e stored procedures de usuários
    │   ├── CategoryModel.js                     # Queries e stored procedures de categorias
    │   └── RevokedTokenModel.js                 # Inserção e consulta na tabela revoked_tokens
    ├── domain/
    │   ├── entities/
    │   │   ├── Task.js                          # Entidade Task com getters/setters e validação
    │   │   ├── Category.js                      # Entidade Category
    │   │   └── User.js                          # Entidade User
    │   ├── enums/
    │   │   ├── TaskPriority.js                  # low | medium | high
    │   │   └── TaskStatus.js                    # pending | in_progress | completed
    │   └── errors/
    │       └── AppError.js                      # Classe base para erros operacionais
    ├── middleware/
    │   ├── authMiddleware.js                    # Autenticação JWT + verificação de revogação
    │   ├── notFoundMiddleware.js                # Handler para rotas não encontradas (404)
    │   └── errorMiddleware.js                   # Handler global de erros (AppError, JSON, MySQL)
    └── database/
        ├── pool.js                              # Pool de conexões mysql2/promise
        ├── Todo_list_model_physical.txt         # DDL das tabelas (MySQL 8.0+)
        └── Model_Physical_TodoList_Procedures.txt # Stored procedures
```

---

## Pré-requisitos

- **Node.js** 18+ (recomendado 20+ ou LTS atual)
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

> - Se `DB_PORT` não for informado, `src/database/pool.js` usa `3306` como padrão.
> - O pool é configurado com `waitForConnections: true`, `connectionLimit: 10` e `queueLimit: 0`.
> - `JWT_SECRET` é obrigatório para assinar e verificar os tokens JWT (`HS256`).

---

## Banco de dados

Os scripts SQL ficam em `src/database/` (formato `.txt`) e definem o banco `todo_list` (`utf8mb4` / `utf8mb4_unicode_ci`):

1. **`Todo_list_model_physical.txt`** — cria o banco e as tabelas:
   - `users` (`id`, `name`, `email` único, `password_hash`)
   - `categories` (`id`, `user_id` FK → `users`, `name`, `created_at`; `UNIQUE (user_id, name)`; `ON DELETE CASCADE`)
   - `tasks` (`id`, `user_id` FK → `users`, `category_id` FK opcional → `categories`, `title`, `content`, `priority`, `status`, `created_at`)
   - `audit` (`id`, `table_name`, `record_id`, `user_id` FK `ON DELETE SET NULL`, `action`, `created_at`, `old_data` JSON, `new_data` JSON)
   - `revoked_tokens` (`jti CHAR(36) PRIMARY KEY`, `expires_at DATETIME NOT NULL`)
   - Índices em `tasks` e `audit` para consultas por usuário, categoria, status e data.

2. **`Model_Physical_TodoList_Procedures.txt`** — deve ser executado **depois** do modelo físico. Define as *stored procedures* alinhadas às tabelas `users`, `categories` e `tasks`:
   - Usuários: `sp_usuarios_inserir`, `sp_usuarios_atualizar`, `sp_usuarios_deletar`
   - Categorias: `sp_categorias_inserir`, `sp_categorias_atualizar`, `sp_categorias_deletar`
   - Tarefas: `sp_tarefas_inserir`, `sp_tarefas_atualizar`, `sp_tarefas_deletar`

> **Atenção:** a primeira linha de `Todo_list_model_physical.txt` contém um caractere `2` solto — remova-o antes de executar o script no MySQL.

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

Quando iniciado corretamente, o servidor escuta na porta `8000`:

```text
servidor rodando na porta 8000
```

URL base: `http://localhost:8000/api`

---

## Endpoints da API

Todas as rotas estão montadas sob o prefixo **`/api`**.

### Públicas

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Verifica a conexão com o MySQL (`SELECT 1`). Retorna `200` (`healthy`) ou `503` (`unhealthy`) |
| `POST` | `/api/auth/register` | Cadastra um novo usuário (`201 Created`) |
| `POST` | `/api/auth/login` | Autentica o usuário e retorna o token JWT (`200 OK`) |

### Protegidas (exigem header `Authorization: Bearer <token>`)

#### Tarefas (`/api/tasks`)

| Método | Rota | Descrição | Parâmetros / Body |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | Lista todas as tarefas do usuário autenticado | — |
| `GET` | `/api/tasks/:id` | Busca uma tarefa pelo ID (se pertencer ao usuário) | Param `id` (inteiro positivo) |
| `POST` | `/api/tasks` | Cria uma nova tarefa (`201 Created`) | Body JSON |
| `PUT` | `/api/tasks/:id` | Atualiza uma tarefa | Param `id` + Body JSON |
| `PATCH` | `/api/tasks/:id` | Atualiza parcialmente uma tarefa | Param `id` + ao menos 1 campo no Body |
| `DELETE` | `/api/tasks/:id` | Remove uma tarefa | Param `id` |

#### Usuários (`/api/users`) e Categorias (`/api/categories`)

| Método | Rota | Status atual |
| --- | --- | --- |
| `GET` | `/api/users/me` | Rota montada (controller/service em ajuste) |
| `PATCH` | `/api/users/me` | Rota montada (controller/service em ajuste) |
| `GET` | `/api/categories` | Rota montada (controller/service ainda vazios) |
| `GET` | `/api/categories/:id` | Rota montada (controller/service ainda vazios) |
| `POST` | `/api/categories` | Rota montada (controller/service ainda vazios) |
| `PUT` | `/api/categories/:id` | Rota montada (controller/service ainda vazios) |
| `PATCH` | `/api/categories/:id` | Rota montada (controller/service ainda vazios) |
| `DELETE` | `/api/categories/:id` | Rota montada (controller/service ainda vazios) |

---

## Corpos JSON prontos para testes

Use os corpos abaixo no **Postman**, **Insomnia**, **Thunder Client** ou `curl`, com o header:

```http
Content-Type: application/json
```

Para rotas protegidas (`/api/tasks`, `/api/users`, `/api/categories`), inclua também:

```http
Authorization: Bearer SEU_TOKEN_JWT
```

### 1. Cadastro de usuário — `POST /api/auth/register`

```json
{
  "name": "Richard Silva",
  "email": "richard@example.com",
  "password": "SenhaForte@123"
}
```

Regras dos campos:
- `name`: string entre 3 e 100 caracteres.
- `email`: e-mail válido (convertido para minúsculo e sem espaços nas pontas).
- `password`: string entre 8 e 72 caracteres.

### 2. Login — `POST /api/auth/login`

```json
{
  "email": "richard@example.com",
  "password": "SenhaForte@123"
}
```

Resposta esperada (`200 OK`):

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 3. Criar tarefa (sem categoria) — `POST /api/tasks`

```json
{
  "title": "Estudar Express 5",
  "content": "Revisar propagação automática de erros em rotas async",
  "priority": "high",
  "status": "pending"
}
```

### 4. Criar tarefa (com categoria) — `POST /api/tasks`

```json
{
  "categoryId": 1,
  "title": "Finalizar documentação da API",
  "content": "Atualizar README com exemplos de autenticação e tarefas",
  "priority": "medium",
  "status": "in_progress"
}
```

> - Não é necessário enviar `userId`: ele é obtido automaticamente do token JWT.
> - `categoryId` é opcional (aceita `null` ou omitido). Quando informado, precisa existir e pertencer ao usuário autenticado.
> - `status` é opcional e assume `"pending"` por padrão.

### 5. Atualizar tarefa (parcial) — `PATCH /api/tasks/1`

```json
{
  "status": "completed",
  "priority": "low"
}
```

### 6. Atualizar tarefa (remover categoria) — `PATCH /api/tasks/1`

```json
{
  "categoryId": null,
  "title": "Estudar Express 5 (revisado)",
  "content": "Revisão concluída e aplicada nos middlewares",
  "priority": "high",
  "status": "completed"
}
```

### Health check — `GET /api/health`

Resposta esperada quando o MySQL está acessível (`200 OK`):

```json
{
  "status": "healthy",
  "database": "connected"
}
```

---

## Validações e regras de domínio

### Autenticação (`src/service/AuthService.js`)

- `name`: string não vazia (`trim`), entre 3 e 100 caracteres.
- `email`: e-mail válido (`trim` + `toLowerCase`).
- `password`: no cadastro, entre 8 e 72 caracteres; no login, mínimo de 1 caractere.

### Tarefas (`src/service/TaskService.js` + `src/domain/entities/Task.js`)

1. **Zod (`TaskService.js`)** — valida e normaliza os dados antes de criar/atualizar:
   - `id` / `userId`: inteiro positivo (não aceita `""`, `null` ou booleanos).
   - `categoryId`: opcional/anulável; quando informado, inteiro positivo pertencente ao usuário autenticado (`CATEGORY_NOT_FOUND`).
   - `title`: string não vazia (`trim`), máximo de 200 caracteres.
   - `content`: string não vazia (`trim`).
   - `priority`: `low`, `medium` ou `high`.
   - `status`: `pending`, `in_progress` ou `completed` (padrão: `pending` na criação).
   - Na atualização (`PUT`/`PATCH`), exige ao menos um campo válido (`EMPTY_UPDATE_DATA`).

2. **Entidade `Task` (`src/domain/entities/Task.js`)** — mantém campos privados (`#id`, `#userId`, `#title`, `#content`, `#status`, `#priority`, `#categoryId`, `#createdAt`) e reaplica validações nos setters, lançando `AppError`.

### Enums disponíveis

| Enum | Arquivo | Valores |
| --- | --- | --- |
| `TaskPriority` | `src/domain/enums/TaskPriority.js` | `"low"`, `"medium"`, `"high"` |
| `TaskStatus` | `src/domain/enums/TaskStatus.js` | `"pending"`, `"in_progress"`, `"completed"` |

---

## Tratamento de erros

Todas as respostas de erro passam por [`src/middleware/errorMiddleware.js`](src/middleware/errorMiddleware.js) e seguem o formato:

```json
{
  "code": "CODIGO_DO_ERRO",
  "message": "Descrição legível do erro."
}
```

### Erros mapeados

| Origem / Código | HTTP | `code` retornado |
| --- | --- | --- |
| `AppError` (Auth, Service, Domain, etc.) | `err.statusCode` | `err.code` (ex.: `TOKEN_MISSING`, `TOKEN_INVALID`, `INVALID_CREDENTIALS`, `TASK_NOT_FOUND`, `CATEGORY_NOT_FOUND`, `EMPTY_UPDATE_DATA`) |
| Rota inexistente (`notFoundMiddleware`) | `404` | `ROUTE_NOT_FOUND` |
| JSON malformado (`SyntaxError`) | `400` | `INVALID_JSON` |
| MySQL `ER_DUP_ENTRY` / `ER_SIGNAL_EXCEPTION` | `409` | `CONFLICT` |
| MySQL `ER_NO_REFERENCED_ROW_2` | `400` | `INVALID_REFERENCE` |
| MySQL `ER_ROW_IS_REFERENCED_2` | `409` | `RESOURCE_IN_USE` |
| MySQL `ER_DATA_TOO_LONG` | `400` | `DATA_TOO_LONG` |
| MySQL `ER_TRUNCATED_WRONG_VALUE*` / `ER_INCORRECT_TYPE` | `400` | `INVALID_FORMAT` |
| Erro não tratado (fallback) | `500` | `INTERNAL_SERVER_ERROR` |

---

## Status dos módulos e pontos em ajuste (WIP)

| Módulo | Routes | Controller | Service | Model | Entity |
| --- | --- | --- | --- | --- | --- |
| **Health** | Implementado | Implementado | — | — | — |
| **Auth** | `register`/`login` | `login`/`register`/`logout` | Implementado | `UserModel` + `RevokedTokenModel` | `User` |
| **Task** | Implementado | Implementado | Implementado | Implementado | Implementado |
| **User** | Implementado | Em ajuste | Vazio | Implementado | Implementado |
| **Category** | Implementado | Esqueleto | Vazio | Em ajuste | Implementado |

### Pontos conhecidos no código atual

Para quem for testar ou contribuir agora, vale observar estes ajustes pendentes:

- **JWT / `authMiddleware` × `AuthService`:**
  - `AuthService.login()` ainda não inclui a claim `jti` no payload do token, enquanto `authMiddleware` rejeita qualquer token sem `payload.jti` (`401 TOKEN_INVALID`).
  - `bootstrap.js` instancia `new AuthService(userModel)` sem passar `revokedTokenModel` (necessário para `logout`).
  - `AuthController.logout` e `AuthService.logout` existem, mas ainda não há rota `POST /api/auth/logout` em `authRoutes.js` (e falta `await` em `this.#revokedTokenModel.insert(...)`).
- **Serialização JSON das entidades:** `Task` e `User` usam campos privados (`#id`, `#title`, etc.) sem método `toJSON()` — ao retornar a instância diretamente em `res.json(...)`, o corpo serializado sai `{}`.
- **`TaskModel.js`:** falta `await` em `connection.query("SELECT @task_id AS id")` dentro de `insert()`.
- **`UserController.js`:** `findMe` lê `const { id } = req.params.id` e `updateMe` lê `const { id } = req.body`, em vez de usar `req.userId`. Além disso, `UserService.js` está vazio.
- **`Category`:**
  - `CategoryController.js` ainda é um esqueleto (e declara `class TaskController`).
  - `CategoryService.js` está vazio.
  - `CategoryModel.js` possui `new new Category(...)`, chamadas `execute`/`query` sem `await`, chamada de `sp_categorias_inserir` sem o parâmetro `OUT @categories_id`, e passa um objeto para o construtor posicional de `Category`.
- **SQL (`Todo_list_model_physical.txt`):** há um caractere `2` solto na primeira linha que precisa ser removido antes da execução no MySQL.
- **Testes automatizados:** ainda não há suíte configurada (`npm test` retorna erro padrão do `npm init`).

---

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com `nodemon src/index.js` |
| `npm start` | Inicia o servidor com `node src/index.js` |
| `npm test` | Ainda não configurado |
| `npx eslint src` | Executa o ESLint nos arquivos de `src/` |

---

## Autor e licença

- **Autor:** Richard
- **Licença:** ISC
