# To-Do List Platform — Backend

API RESTful em desenvolvimento para gerenciamento de tarefas (To-Do List) com **Node.js**, **Express 5**, **MySQL 8.0+** e **Zod**, estruturada em camadas com injeção de dependência e uso de *stored procedures* no banco de dados.

> **Status do projeto:** Em desenvolvimento (MVP em construção). O módulo de **Tarefas (`Task`)** é o fluxo mais avançado; os módulos de **Usuários (`User`)**, **Categorias (`Category`)** e **Autenticação (`Auth`)** estão parcialmente estruturados.

---

## Sumário

- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura e funcionamento](#arquitetura-e-funcionamento)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Banco de dados](#banco-de-dados)
- [Como executar](#como-executar)
- [Endpoints da API (`Task`)](#endpoints-da-api-task)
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
| **Zod** | `^4.6.7` | Validação e coerção dos dados de entrada na camada de serviço |
| **dotenv** | `^18.0.10` | Carregamento das variáveis de ambiente via `.env` |
| **jsonwebtoken** | `^9.0.3` | Instalado para futura autenticação JWT |
| **Nodemon** | `^3.1.14` (dev) | Reinício automático em desenvolvimento |
| **ESLint** | `^10.14.0` (dev) | Padronização e análise estática de código |

---

## Arquitetura e funcionamento

O projeto segue uma arquitetura em camadas com **injeção de dependência**, montada em `src/bootstrap/bootstrap.js`:

```text
Requisição HTTP
   │
   ▼
Routes (src/routes/)
   │  Encaminha para o controller correspondente
   ▼
Controller (src/controller/)
   │  Extrai dados da requisição (params, query, body) e devolve a resposta HTTP
   ▼
Service (src/service/)
   │  Valida entradas com Zod, aplica regras de negócio e instancia entidades de domínio
   ▼
Domain (src/domain/)
   │  Entidades com campos privados e setters validadores, Enums e AppError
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

1. `src/index.js` importa `app` de `src/bootstrap/bootstrap.js` e sobe o servidor na porta **`8000`**.
2. `src/bootstrap/bootstrap.js`:
   - Cria a aplicação Express e registra `express.json()`.
   - Instancia `HealthController(pool)` e a pilha de tarefas (`TaskModel` → `TaskService` → `TaskController`).
   - Monta as rotas sob o prefixo **`/api`**.
   - Registra `notFoundMiddleware` e `errorMiddleware` ao final da cadeia.

---

## Estrutura de pastas

```text
todolist_platform_backend/
├── .env.example
├── eslint.config.js
├── package.json
└── src/
    ├── index.js                         # Ponto de entrada (porta 8000)
    ├── bootstrap/
    │   └── bootstrap.js                 # Montagem do Express, DI e middlewares
    ├── routes/
    │   ├── routes.js                    # Agregador de rotas (/tasks, /users, /categories)
    │   ├── taskRoutes.js                # Rotas CRUD de tarefas
    │   ├── userRoutes.js                # (vazio - planejado)
    │   ├── categoryRoutes.js            # (vazio - planejado)
    │   └── authRoutes.js                # (vazio - planejado)
    ├── controller/
    │   ├── HeathController.js           # Health check do banco (SELECT 1)
    │   ├── TaskController.js            # Implementado
    │   ├── UserController.js            # Esqueleto
    │   ├── CategoryController.js        # Esqueleto
    │   └── AuthController.js            # Esqueleto
    ├── service/
    │   ├── TaskService.js               # Validação Zod + regras de negócio
    │   ├── UserService.js               # Esqueleto
    │   ├── CategoryService.js           # Esqueleto
    │   └── AuthService.js               # Esqueleto
    ├── model/
    │   ├── TaskModel.js                 # Acesso ao MySQL + procedures de tarefas
    │   ├── UserModel.js                 # Acesso ao MySQL + procedures de usuários
    │   └── CategoryModel.js             # Acesso ao MySQL + procedures de categorias
    ├── domain/
    │   ├── entities/
    │   │   ├── Task.js                  # Entidade Task com getters/setters e validação
    │   │   ├── Category.js              # Entidade Category
    │   │   └── User.js                  # Entidade User
    │   ├── enums/
    │   │   ├── TaskPriority.js          # low | medium | high
    │   │   └── TaskStatus.js            # pending | in_progress | completed
    │   └── errors/
    │       └── AppError.js              # Classe base para erros operacionais
    ├── middleware/
    │   ├── notFoundMiddleware.js        # Handler para rotas não encontradas (404)
    │   └── errorMiddleware.js           # Handler global de erros (AppError, JSON, MySQL)
    └── database/
        ├── pool.js                      # Pool de conexões mysql2/promise
        ├── Todo_list_model_physical.txt # DDL das tabelas (MySQL 8.0+)
        ├── Model_Physical_TodoList_Procedures.txt # Stored procedures
        └── Model_physical_DCL.txt       # Script de usuários e permissões (DCL)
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

3. Preencha as variáveis de conexão com o MySQL:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=seu_usuario
DB_NAME=todo_list
DB_PASSWORD=sua_senha
```

> Caso `DB_PORT` não seja informado, `src/database/pool.js` usa `3306` como padrão. O pool é configurado com `waitForConnections: true`, `connectionLimit: 10` e `queueLimit: 0`.

---

## Banco de dados

Os scripts SQL ficam em `src/database/` (em formato `.txt`) e definem o banco `todo_list` (versão 3, com categorias pertencentes ao usuário):

1. **`Todo_list_model_physical.txt`** — cria o banco `todo_list` (`utf8mb4` / `utf8mb4_unicode_ci`) e as tabelas:
   - `users` (`id`, `name`, `email` único, `password_hash`)
   - `categories` (`id`, `user_id` FK → `users`, `name`, `created_at`; `UNIQUE (user_id, name)`; `ON DELETE CASCADE`)
   - `tasks` (`id`, `user_id` FK → `users`, `category_id` FK opcional → `categories`, `title`, `content`, `priority`, `status`, `created_at`)
   - `audit` (`id`, `table_name`, `record_id`, `user_id` FK `ON DELETE SET NULL`, `action`, `created_at`, `old_data` JSON, `new_data` JSON)
   - Índices em `tasks` e `audit` para consultas por usuário, categoria, status e data.

2. **`Model_Physical_TodoList_Procedures.txt`** — define as *stored procedures* de inserção, atualização e remoção:
   - Usuários: `sp_usuarios_inserir`, `sp_usuarios_atualizar`, `sp_usuarios_deletar`
   - Categorias: `sp_categorias_inserir`, `sp_categorias_atualizar`, `sp_categorias_deletar`
   - Tarefas: `sp_tarefas_inserir`, `sp_tarefas_atualizar`, `sp_tarefas_deletar`

3. **`Model_physical_DCL.txt`** — exemplo de criação de usuários (`Admin_todo_list` e `user_todo_list`) e concessão de privilégios no banco `todo_list`.

> **Atenção:** antes de executar os scripts no MySQL, verifique as observações na seção [Status dos módulos e pontos em ajuste (WIP)](#status-dos-módulos-e-pontos-em-ajuste-wip) — atualmente há divergência entre nomes de tabelas/enums em inglês (DDL) e em português (procedures/DCL), além de credenciais de exemplo em `Model_physical_DCL.txt` que devem ser substituídas em qualquer ambiente real.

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

Quando conectado corretamente, o servidor escuta na porta `8000`:

```text
servidor rodando na porta 8000
```

URL base: `http://localhost:8000/api`

---

## Endpoints da API (`Task`)

As rotas abaixo estão definidas em `src/routes/taskRoutes.js` e montadas em `/api/tasks` por `src/routes/routes.js`:

| Método | Rota | Descrição | Parâmetros / Body |
| --- | --- | --- | --- |
| `GET` | `/api/tasks?userId=1` | Lista todas as tarefas de um usuário | Query `userId` (inteiro positivo, obrigatório) |
| `GET` | `/api/tasks/:id` | Busca uma tarefa pelo ID | Param `id` (inteiro positivo) |
| `POST` | `/api/tasks` | Cria uma nova tarefa | Body JSON (veja exemplo abaixo) |
| `PUT` | `/api/tasks/:id` | Atualiza uma tarefa | Param `id` + Body JSON |
| `PATCH` | `/api/tasks/:id` | Atualiza parcialmente uma tarefa | Param `id` + ao menos 1 campo no Body |
| `DELETE` | `/api/tasks/:id` | Remove uma tarefa | Param `id` |

### Exemplo: criar tarefa (`POST /api/tasks`)

```json
{
  "userId": 1,
  "categoryId": 2,
  "title": "Estudar Express 5",
  "content": "Revisar tratamento automático de erros em rotas async",
  "priority": "high",
  "status": "pending"
}
```

- `categoryId` é opcional (aceita `null` ou omitido).
- `status` é opcional e assume `"pending"` por padrão.

### Exemplo: atualizar parcialmente (`PATCH /api/tasks/:id`)

```json
{
  "status": "in_progress",
  "priority": "medium"
}
```

### Health check (preparado)

`HeathController.js` implementa `check(req, res)` executando `SELECT 1` no pool:

- **200 OK** quando conectado: `{ "status": "healthy", "database": "connected" }`
- **503 Service Unavailable** quando desconectado: `{ "status": "unhealthy", "database": "disconnected" }`

*(O controller já é instanciado em `bootstrap.js`, mas ainda não está vinculado a uma rota em `routes.js`.)*

---

## Validações e regras de domínio

A validação de tarefas acontece em duas camadas:

1. **Zod (`src/service/TaskService.js`)** — valida e normaliza os dados de entrada antes de criar/atualizar:
   - `userId` / `id`: inteiro positivo (não aceita `""`, `null` ou booleanos).
   - `categoryId`: opcional/anulável; quando informado, inteiro positivo.
   - `title`: string não vazia (após `trim`), máximo de 200 caracteres.
   - `content`: string não vazia (após `trim`).
   - `priority`: enum `low`, `medium` ou `high`.
   - `status`: enum `pending`, `in_progress` ou `completed` (padrão: `pending` na criação).
   - Na atualização, exige ao menos um campo válido (`EMPTY_UPDATE_DATA`).

2. **Entidade `Task` (`src/domain/entities/Task.js`)** — mantém os campos privados (`#id`, `#userId`, `#title`, `#content`, `#status`, `#priority`, `#categoryId`, `#createdAt`) e reaplica validações nos setters, lançando `AppError`.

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

### Erros mapeados

| Origem / Código | HTTP | `code` retornado |
| --- | --- | --- |
| `AppError` (Service, Domain, etc.) | `err.statusCode` | `err.code` (ex.: `TASK_NOT_FOUND`, `INVALID_TASK_ID`, `INVALID_PRIORITY`) |
| Rota inexistente (`notFoundMiddleware`) | `404` | `ROUTE_NOT_FOUND` |
| JSON malformado (`SyntaxError`) | `400` | `INVALID_JSON` |
| MySQL `ER_DUP_ENTRY` | `409` | `CONFLICT` |
| MySQL `ER_NO_REFERENCED_ROW_2` | `400` | `INVALID_REFERENCE` |
| MySQL `ER_ROW_IS_REFERENCED_2` | `409` | `RESOURCE_IN_USE` |
| MySQL `ER_DATA_TOO_LONG` | `400` | `DATA_TOO_LONG` |
| MySQL `ER_TRUNCATED_WRONG_VALUE*` / `ER_INCORRECT_TYPE` | `400` | `INVALID_FORMAT` |
| Erro não tratado (fallback) | `500` | `INTERNAL_SERVER_ERROR` |

---

## Status dos módulos e pontos em ajuste (WIP)

| Módulo | Routes | Controller | Service | Model | Entity |
| --- | --- | --- | --- | --- | --- |
| **Task** | Implementado | Implementado | Implementado | Implementado | Implementado |
| **Health** | Não montado | Implementado | — | — | — |
| **User** | Vazio | Esqueleto | Esqueleto | Implementado | Implementado |
| **Category** | Vazio | Esqueleto | Esqueleto | Implementado | Implementado |
| **Auth** | Vazio | Esqueleto | Esqueleto | — | — |

### Pontos conhecidos que impedem a execução ponta a ponta no estado atual

Como o repositório está em construção ativa, vale registrar os pontos encontrados na análise do código:

- **Bootstrap × Rotas:** `src/bootstrap/bootstrap.js` importa `{ createRouter }` e passa apenas `taskController`, enquanto `src/routes/routes.js` exporta `createRoutes(controllers)` esperando `{ task, user, category }`.
- **Rotas vazias:** `userRoutes.js`, `categoryRoutes.js` e `authRoutes.js` ainda estão vazios.
- **`TaskController.js`:**
  - O método está nomeado `pacth` (em vez de `patch`, referenciado em `taskRoutes.js`).
  - Os métodos `update`, `pacth` e `delete` leem `id` de `req.body` em vez de `req.params`.
  - O retorno de `create` usa status `200` (usualmente `201`).
  - A entidade `Task` utiliza campos privados (`#id`, `#title`, etc.), portanto serializá-la diretamente em `res.json(...)` gera `{}` sem um método `toJSON()` ou mapeamento para objeto simples.
- **`TaskModel.js`:** falta `await` em `connection.query("SELECT @task_id AS id")` dentro de `insert()`.
- **`CategoryModel.js` e `UserModel.js`:** imports sem extensão `.js` (obrigatória em ES Modules); em `CategoryModel.js` há `new new Category(...)`, chamadas `conexao.execute` / `connection.query` sem `await` e `sp_categorias_inserir` sem o parâmetro `OUT @categories_id`. Os construtores de `Category` e `User` recebem argumentos posicionais, enquanto os models passam um objeto.
- **Nomes das classes nos esqueletos:** `AuthController.js`, `CategoryController.js` e `UserController.js` ainda declaram `class TaskController`.
- **Scripts SQL:**
  - `Todo_list_model_physical.txt` tem um caractere `2` solto na primeira linha e define tabelas/colunas/enums em **inglês** (`users`, `categories`, `tasks`, `audit`; `low`/`medium`/`high`; `pending`/`in_progress`/`completed`).
  - `Model_Physical_TodoList_Procedures.txt` e `Model_physical_DCL.txt` ainda usam nomes em **português** (`usuarios`, `categorias`, `tarefas`, `auditoria`; `'baixa'/'média'/'alta'`; `'a fazer'/'em andamento'/'concluido'`). O arquivo de procedures também tem um `*` solto no final da última linha comentada.
  - `Model_physical_DCL.txt` contém senhas de exemplo — altere antes de usar fora de testes locais.
- **Testes:** ainda não há suíte de testes automatizados configurada (`npm test` retorna erro padrão do `npm init`).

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
