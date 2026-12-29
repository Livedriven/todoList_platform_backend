# Testes Unitários

Este documento descreve a organização, as decisões técnicas, os cenários cobertos, os erros comuns e os possíveis falsos positivos dos testes unitários do projeto.

## Como executar

```bash
# Todos os testes (unitários + integração)
npm test

# Apenas unitários
node --test "test/unit/**/*.test.js"

# Um arquivo específico
node --test test/unit/domain/Task.test.js
```

## Decisões de teste

- **Runner e asserções nativos:** uso de `node:test` (`describe`, `it`, `before`, `after`) e `node:assert/strict`, alinhados ao script `"test": "node --test"` do `package.json`.
- **Sem dependência externa:** nenhum teste unitário acessa o banco MySQL ou exige `certs/ca.pem`.
- **Sem JSDoc:** seguimos o padrão do projeto sem tipagem via comentários JSDoc.
- **Helpers centralizados:** [test/test.js](../../test/test.js) concentra o que é reutilizado entre arquivos:
  - `setupTestEnv(overrides)` / `cleanupTestEnv({ pool })` / `registerTestHooks()` — carrega variáveis de ambiente (`NODE_ENV=test` e fallback de `JWT_SECRET`), tira snapshot de `process.env` e restaura tudo ao final.
  - `createRes()` — mock simples de resposta Express (`status`, `json`, `end`).
  - `isAppError(statusCode, code)` e `assertRejectsAppError(fn, statusCode, code)` — validam instância lógica (`name === "AppError"`), `statusCode` e `code`.
  - `createPoolMock({ rows, error, insertId, onExecute })` — double de pool/conexão MySQL com rastreio de `connection.release()`.
- **Dois cenários por método:** cada método de cada classe testa um cenário de funcionamento (caminho feliz) e um cenário de erro (exceção, `null` ou propagação de falha).

## Estrutura de pastas

```text
test/
├── test.js
└── unit/
    ├── domain/
    │   ├── AppError.test.js
    │   ├── Category.test.js
    │   ├── Task.test.js
    │   └── User.test.js
    ├── service/
    │   ├── AuthService.test.js
    │   ├── CategoryService.test.js
    │   ├── TaskService.test.js
    │   └── UserService.test.js
    ├── controller/
    │   ├── AuthController.test.js
    │   ├── CategoryController.test.js
    │   ├── HealthController.test.js
    │   ├── TaskController.test.js
    │   └── UserController.test.js
    └── model/
        ├── CategoryModel.test.js
        ├── RevokedTokenModel.test.js
        ├── TaskModel.test.js
        └── UserModel.test.js
```

## Cenários testados

Total atual: **135 testes unitários** distribuídos em **17 suítes**.

### Domain (`test/unit/domain/`)

| Classe | Métodos | Cenários |
| --- | --- | --- |
| `AppError` | `constructor` | Valores explícitos (`statusCode`, `code`) e valores padrão (`400`, `APP_ERROR`). |
| `Category` | `constructor`/getters, `setUserId`, `setCategory` | Criação válida e conversão de string numérica; trim no nome; erros `INVALID_USER_ID` e `INVALID_CATEGORY`. |
| `Task` | `constructor`/getters, `setCategoryId`, `setPriority`, `setTitle`, `setContent`, `setStatus` | Criação válida, `categoryId` inteiro ou `null`, trim em título/conteúdo; erros `INVALID_CATEGORY_ID`, `INVALID_PRIORITY`, `INVALID_TITLE`, `INVALID_CONTENT`, `INVALID_STATUS`. |
| `User` | `constructor`/getters, `setEmail`, `setName` | Criação válida, normalização de e-mail (trim + lowercase), trim no nome; erros `INVALID_EMAIL` e `INVALID_NAME`. |

### Service (`test/unit/service/`)

| Classe | Métodos | Cenários |
| --- | --- | --- |
| `AuthService` | `login`, `register`, `logout` | Login com verificação real de hash bcrypt e assinatura JWT HS256; cadastro com hash de senha; revogação de token; erros `INVALID_CREDENTIALS`, `INVALID_REGISTER_DATA`, `TOKEN_INVALID`. |
| `CategoryService` | `findAll`, `findById`, `create`, `update`, `delete` | CRUD completo com model stubado; erros `INVALID_USER_ID`, `CATEGORY_NOT_FOUND` (inclui categoria de outro usuário), `CATEGORY_CREATE_FAILED`, `EMPTY_UPDATE_DATA`. |
| `TaskService` | `findAll`, `findById`, `create`, `update`, `delete` | CRUD completo e validação de dono da categoria; erros `CATEGORY_NOT_FOUND`, `TASK_NOT_FOUND`, `INVALID_TASK_DATA`, `EMPTY_UPDATE_DATA`. |
| `UserService` | `findMe`, `updateMe`, `deleteMe` | Busca, atualização e exclusão com revogação do token; erros `USER_NOT_FOUND`, `EMPTY_UPDATE_DATA`. |

### Controller (`test/unit/controller/`)

| Classe | Métodos | Cenários |
| --- | --- | --- |
| `AuthController` | `login`, `logout`, `register` | Respostas `200`, `204` e `201` com formatação via `#toResponse`; propagação de erro do service. |
| `CategoryController` | `findAll`, `findById`, `create`, `update`, `delete` | Respostas `200`/`201` com JSON formatado; propagação de erro do service. |
| `HealthController` | `check` | `200` (`healthy`/`connected`) quando `SELECT 1` funciona e `503` (`unhealthy`/`disconnected`) quando falha. |
| `TaskController` | `findAll`, `findById`, `create`, `update`, `patch`, `delete` | Respostas `200`/`201` com JSON formatado; propagação de erro do service. |
| `UserController` | `findMe`, `updateMe`, `deleteMe` | Respostas `200` com JSON formatado; propagação de erro do service. |

### Model (`test/unit/model/`)

| Classe | Métodos | Cenários |
| --- | --- | --- |
| `CategoryModel` | `findAll`, `findById`, `insert`, `update`, `delete` | Mapeamento para entidade `Category`, `null` quando não existe, `connection.release()` em sucesso/erro no `insert` e propagação de erro do banco. |
| `RevokedTokenModel` | `insert`, `exists` | Envio de `[jti, expiresAt]`, retorno booleano `true` e propagação de erro. |
| `TaskModel` | `findById`, `findAll`, `findByCategoryId`, `insert`, `update`, `delete` | Mapeamento para `Task`, `null` quando não existe, `connection.release()` no `insert` e propagação de erro. |
| `UserModel` | `findById`, `findByEmailForAuthentication`, `findByEmail`, `insert`, `update`, `updatePassword`, `delete` | Mapeamento para `User` e objeto com `passwordHash`, erro quando `passwordHash` está vazio, `connection.release()` no `insert` e propagação de erro. |

## Erros comuns encontrados e validados

- **Isolamento de dados entre usuários:** `findById` em `CategoryService` e `TaskService` lança `404` quando o recurso pertence a outro `userId` (evita vazar existência de recursos alheios).
- **Payload vazio em atualização:** `update`/`updateMe` rejeitam `{}` com `400 EMPTY_UPDATE_DATA`.
- **Vazamento de conexão no pool:** os testes de `insert` dos models garantem que `connection.release()` seja chamado mesmo quando a query lança erro.
- **Senha sem hash / vazia:** `AuthService.register` garante que a senha salva não é texto puro; `UserModel.updatePassword` rejeita `passwordHash` vazio.
- **Normalização de entradas:** entidades removem espaços extras (`trim`) e convertem e-mail para minúsculas antes de salvar.
- **Banco indisponível no health check:** `HealthController.check` captura a exceção e responde `503` em vez de quebrar a requisição com `500`.

## Possíveis falsos positivos

- **Erro genérico nos controllers:** nos testes unitários dos controllers, os stubs lançam `new Error("falha")` genérico em vez de `AppError`. Isso confirma a propagação da exceção, mas não valida sozinho como o `errorMiddleware` traduz o erro para HTTP (isso é coberto nos testes de integração).
- **SQL e stored procedures não executados:** `createPoolMock` identifica consultas por `sql.startsWith("SELECT")` e não valida sintaxe SQL, nomes de colunas, parâmetros das stored procedures (`sp_*`) nem constraints (`UNIQUE`, `FOREIGN KEY`).
- **Apenas 2 cenários por método:** casos de borda extras (ex.: nome com mais de 150/200 caracteres, `categoryId` booleano, token expirado vs. `jti` ausente, `updatePassword` via `UserService.updateMe`) ainda não têm testes dedicados.
- **Assinatura de `isAppError`:** o helper verifica `err.name === "AppError"` em vez de `err instanceof AppError`. Em cenários muito específicos, um erro customizado com o mesmo `name` passaria na checagem.
- **Acoplamento ao texto `SELECT` no mock:** se um método de model usar query que comece com espaço ou letra minúscula (`select`), `createPoolMock` não retornará `rows` corretamente.
