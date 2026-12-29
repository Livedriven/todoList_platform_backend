# To-Do List Platform — Backend
 
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)
 
API RESTful para gerenciamento de tarefas (To-Do List) construída com **Node.js**, **Express 5**, **MySQL 8.0+**, **JWT**, **bcrypt** e **Zod**. O projeto utiliza arquitetura em camadas com injeção de dependência, autenticação via token Bearer com revogação (*blacklist*) e *stored procedures* no banco de dados. A aplicação e o banco rodam em contêineres com **Docker Compose**, com conexão criptografada (TLS).
 
---
 
## Sumário
 
- [To-Do List Platform — Backend](#to-do-list-platform--backend)
  - [Sumário](#sumário)
  - [Tecnologias utilizadas](#tecnologias-utilizadas)
  - [Arquitetura e funcionamento](#arquitetura-e-funcionamento)
    - [Fluxo de inicialização](#fluxo-de-inicialização)
  - [Estrutura de pastas](#estrutura-de-pastas)
  - [Pré-requisitos](#pré-requisitos)
  - [Configuração do ambiente](#configuração-do-ambiente)
  - [Banco de dados](#banco-de-dados)
  - [Como executar](#como-executar)
    - [Comandos úteis](#comandos-úteis)
    - [Segurança](#segurança)
  - [Documentação da API](#documentação-da-api)
  - [Autenticação](#autenticação)
  - [Endpoints da API](#endpoints-da-api)
    - [Health Check](#health-check)
    - [Auth (`/api/auth`)](#auth-apiauth)
    - [Users (`/api/users`)](#users-apiusers)
    - [Categories (`/api/categories`)](#categories-apicategories)
    - [Tasks (`/api/tasks`)](#tasks-apitasks)
  - [Validações e regras de domínio](#validações-e-regras-de-domínio)
    - [Enums disponíveis](#enums-disponíveis)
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
| **Docker / Docker Compose** | imagens `node:24-alpine` e `mysql:8.4` | Execução da API e do banco em contêineres |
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
├── .dockerignore
├── .env.example
├── Dockerfile                           # Imagem da API
├── docker-compose.yml                   # API, banco e cópia do certificado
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
        ├── 01-tabelas.sql           # DDL das tabelas
        └── 02-procedures.sql        # Stored procedures
```
 
---
 
## Pré-requisitos
 
- **Docker** com **Docker Compose** (no Windows, o Docker Desktop em execução)
- **Git**, para clonar o repositório
 
Não é necessário instalar Node.js nem MySQL na máquina.
 
---
 
## Configuração do ambiente
 
1. Na raiz do projeto, crie o arquivo `.env`:
 
```env
DB_HOST=todo-db
DB_PORT=3306
DB_USER=root
DB_NAME=todo_list
DB_PASSWORD=sua_senha
JWT_SECRET=uma_chave_secreta_forte_e_aleatoria
```
 
| Variável | Observação |
| --- | --- |
| `DB_HOST` | Nome do serviço do banco no Compose |
| `DB_PORT` | Porta do MySQL dentro da rede do Compose |
| `DB_USER` | `root`, apenas para desenvolvimento |
| `DB_NAME` | Deve ser `todo_list`, o mesmo nome usado nos scripts SQL |
| `DB_PASSWORD` | Define a senha do `root` na primeira inicialização. Evite espaços, aspas e `$` |
| `JWT_SECRET` | Obrigatório para assinar e verificar os tokens JWT |
 
O `.env` contém segredos e não deve ser versionado.
 
---
 
## Banco de dados
 
Na **primeira inicialização**, com o volume vazio, o MySQL executa em ordem alfabética os scripts de `src/database/`:
 
1. **`01-tabelas.sql`**: cria o banco `todo_list` (`utf8mb4` / `utf8mb4_unicode_ci`) e as tabelas:
   - `users` (`id`, `name`, `email` único, `password_hash`)
   - `categories` (`id`, `user_id` FK → `users`, `name`, `created_at`; `UNIQUE (user_id, name)`; `ON DELETE CASCADE`)
   - `tasks` (`id`, `user_id` FK → `users`, `category_id` FK opcional → `categories`, `title`, `content`, `priority`, `status`, `created_at`)
   - `audit` (`id`, `table_name`, `record_id`, `user_id` FK `ON DELETE SET NULL`, `action`, `created_at`, `old_data` JSON, `new_data` JSON)
   - `revoked_tokens` (`jti` CHAR(36) PK, `expires_at` DATETIME)
   - Índices em `tasks` e `audit` para consultas por usuário, categoria, status e data.
 
2. **`02-procedures.sql`**: cria as *stored procedures*:
   - Usuários: `sp_usuarios_inserir`, `sp_usuarios_atualizar`, `sp_usuarios_deletar`
   - Categorias: `sp_categorias_inserir`, `sp_categorias_atualizar`, `sp_categorias_deletar`
   - Tarefas: `sp_tarefas_inserir`, `sp_tarefas_atualizar`, `sp_tarefas_deletar`
 
Os dados ficam no volume `todo-dados` e permanecem mesmo que os contêineres sejam removidos.
 
---
 
## Como executar
 
Na raiz do projeto:
 
```bash
docker compose up -d --build
docker compose ps -a
```
 
A primeira execução demora mais, porque baixa as imagens e cria o banco. O resultado esperado é:
 
| Serviço | Status | Função |
| --- | --- | --- |
| `todo-db` | `Up (healthy)` | Banco MySQL |
| `todo-certs` | `Exited (0)` | Copia o certificado e encerra |
| `todo-api` | `Up` | API na porta `3000` |
 
Para confirmar a conexão com o banco, acesse [http://localhost:3000/api/health](http://localhost:3000/api/health).
 
URL base: **`http://localhost:3000/api`**
 
### Comandos úteis
 
| Comando | Descrição |
| --- | --- |
| `docker compose logs -f todo-api` | Acompanha os logs da API |
| `docker compose exec todo-db mysql -u root -p todo_list` | Abre o terminal do MySQL |
| `docker compose up -d --build` | Reconstrói após alterar o código |
| `docker compose down` | Remove os contêineres e mantém os dados |
| `docker compose down -v` | Remove também os volumes e **apaga o banco** |
 
### Segurança
 
- A conexão entre a API e o MySQL usa **TLS**: a API valida o certificado com a autoridade (`ca.pem`) gerada pelo MySQL. O nome do servidor não é verificado.
- O serviço `todo-certs` copia apenas o `ca.pem` para o volume `certs`. A API monta esse volume somente para leitura e não acessa os arquivos do banco.
- A porta do MySQL não é publicada: o banco só é acessível pela rede interna do Compose.
- O `.env` não é copiado para a imagem.
 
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
- A execução suportada é via Docker Compose. Fora dele, `src/database/pool.js` exige o certificado em `certs/ca.pem` e um `.env` apontando para o seu MySQL.
- Melhorias previstas: usuário próprio do banco para a API e execução da imagem sem `root`.
- A tabela `audit` está criada no modelo físico do banco, pronta para uso futuro em logs/auditoria.
- Os arquivos de controle mantêm o nome `src/controller/HeathController.js` (grafia original do repositório).
 
---
 
## Autor e licença
 
- **Autor:** Richard
- **Licença:** ISC
 