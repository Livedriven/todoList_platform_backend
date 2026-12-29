# Testes de Integração

Este documento explica a arquitetura, as decisões de teste, os test doubles utilizados, os cenários cobertos, os erros comuns e os possíveis falsos positivos dos testes de integração da API.

## Como executar

```bash
# Todos os testes (unitários + integração)
npm test

# Apenas integração
node --test "test/integracao/**/*.test.js"

# Um endpoint específico
node --test test/integracao/tasks/tasks.test.js
```

## Decisões de teste

- **App Express real com `supertest`:** cada teste faz requisições HTTP reais contra uma instância Express montada com as rotas (`createRoutes`), autenticação (`createAuthMiddleware`), tratamento de rota não encontrada (`notFoundMiddleware`), tratamento de erros (`errorMiddleware`), controllers e services reais.
- **Organização por endpoint:** os testes ficam em `test/integracao/<endpoint>/`, espelhando os grupos definidos em `src/routes/routes.js`.
- **Test doubles no lugar do banco:** para manter os testes rápidos, determinísticos e executáveis sem MySQL nem `certs/ca.pem`, a camada de persistência (`pool` e models) é substituída por doubles em memória.
- **JWT real no fluxo de autenticação:** os testes assinam tokens HS256 reais com `process.env.JWT_SECRET` (configurado por `registerTestHooks()` de [test/test.js](../../test/test.js)), exercitando o `authMiddleware` de ponta a ponta.
- **Dois cenários por endpoint:** cada rota testa um cenário de sucesso e um cenário de erro HTTP.

## Estrutura de pastas

```text
test/integracao/
├── createTestApp.js
├── health/
│   └── health.test.js
├── auth/
│   └── auth.test.js
├── users/
│   └── users.test.js
├── categories/
│   └── categories.test.js
└── tasks/
    └── tasks.test.js
```

## Doubles de teste

Os doubles padrão ficam em [createTestApp.js](../../test/integracao/createTestApp.js), dentro de `createTestApp(doubles = {})`:

- **`pool` (stub):** responde `SELECT 1` por padrão; pode ser sobrescrito para simular banco indisponível (`503`).
- **`userModel` (stub):** métodos `findById`, `findByEmailForAuthentication`, `insert`, `update`, `updatePassword` e `delete` retornam `null` por padrão.
- **`revokedTokenModel` (fake em memória):** usa um `Set` (`revokedTokens`) para gravar `jti` no `insert` e consultar no `exists`. Permite validar o efeito real de `/api/auth/logout` e `DELETE /api/users/me`.
- **`categoryModel` (stub):** métodos `findAll`, `findById`, `insert`, `update` e `delete` com retornos vazios/`null` por padrão.
- **`taskModel` (stub):** métodos `findAll`, `findByCategoryId`, `findById`, `insert`, `update` e `delete` com retornos vazios/`null` por padrão.
- **Helper `makeAuthHeader(userId, jti)`:** gera `{ header: "Bearer <jwt>", jti }` válido para rotas protegidas.

Cada arquivo de teste sobrescreve apenas os métodos necessários no objeto `doubles` passado para `createTestApp({ ... })`.

## Cenários testados

Total atual: **37 testes de integração** distribuídos em **5 suítes**.

### `health/` — `/api/health`
| Rota | Sucesso | Erro |
| --- | --- | --- |
| `GET /api/health` | `200` com `{ status: "healthy", database: "connected" }` | `503` com `{ status: "unhealthy", database: "disconnected" }` quando `pool.execute` lança erro |

### `auth/` — `/api/auth`
| Rota | Sucesso | Erro |
| --- | --- | --- |
| `POST /api/auth/register` | `201` com usuário criado (sem `passwordHash`) | `400 INVALID_REGISTER_DATA` com dados inválidos |
| `POST /api/auth/login` | `200` com `token` e `user` | `401 INVALID_CREDENTIALS` com credenciais inválidas |
| `POST /api/auth/logout` | `204` e `jti` adicionado em `revokedTokens` | `401 TOKEN_MISSING` sem header `Authorization` |

### `users/` — `/api/users`
| Rota | Sucesso | Erro |
| --- | --- | --- |
| `GET /api/users/me` | `200` com usuário autenticado | `401 TOKEN_MISSING` sem token |
| `PATCH /api/users/me` | `200` com nome atualizado | `400 EMPTY_UPDATE_DATA` com payload vazio `{}` |
| `DELETE /api/users/me` | `200` com usuário removido e `jti` revogado | `404 USER_NOT_FOUND` quando não existe |

### `categories/` — `/api/categories`
| Rota | Sucesso | Erro |
| --- | --- | --- |
| `GET /api/categories` | `200` com lista de categorias | `401 TOKEN_MISSING` sem token |
| `GET /api/categories/:id` | `200` com categoria do usuário | `404 CATEGORY_NOT_FOUND` quando não existe |
| `POST /api/categories` | `201` com categoria criada | `400 INVALID_CATEGORY_DATA` com nome vazio |
| `PUT /api/categories/:id` | `200` com categoria atualizada | `400 EMPTY_UPDATE_DATA` com payload vazio `{}` |
| `DELETE /api/categories/:id` | `200` com categoria removida | `404 CATEGORY_NOT_FOUND` quando não existe |

### `tasks/` — `/api/tasks`
| Rota | Sucesso | Erro |
| --- | --- | --- |
| `GET /api/tasks` | `200` com lista de tarefas | `401 TOKEN_MISSING` sem token |
| `GET /api/tasks/:id` | `200` com tarefa do usuário | `404 TASK_NOT_FOUND` quando não existe |
| `POST /api/tasks` | `201` com tarefa criada (categoria validada) | `400 INVALID_TASK_DATA` com dados inválidos |
| `PUT /api/tasks/:id` | `200` com tarefa atualizada | `400 EMPTY_UPDATE_DATA` com payload vazio `{}` |
| `PATCH /api/tasks/:id` | `200` com atualização parcial de `status` | `404 TASK_NOT_FOUND` quando não existe |
| `DELETE /api/tasks/:id` | `200` com tarefa removida | `404 TASK_NOT_FOUND` quando não existe |

## Erros comuns encontrados e validados

- **Acesso sem autenticação:** rotas protegidas retornam `401 TOKEN_MISSING` quando o header `Authorization` não é enviado.
- **Formato de erro padronizado:** erros lançados com `AppError` (tanto pela service quanto pelo middleware) são convertidos pelo `errorMiddleware` em `{ code, message }` com o status HTTP correto.
- **Revogação de token após logout ou exclusão de conta:** tanto `POST /api/auth/logout` quanto `DELETE /api/users/me` registram o `jti` no fake `revokedTokenModel`.
- **Validação de entrada antes da persistência:** Zod barra payloads inválidos ou vazios (`400`) antes de chamar o model.
- **Saúde do banco no endpoint público:** `GET /api/health` devolve `503` sem vazar stack trace quando o banco cai.

## Possíveis falsos positivos

- **Ausência de banco MySQL real:** como os models são substituídos por doubles em memória, esses testes não validam:
  - SQL real e stored procedures (`sp_usuarios_*`, `sp_categorias_*`, `sp_tarefas_*`);
  - erros reais do MySQL mapeados no `errorMiddleware` (`ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`, `ER_SIGNAL_EXCEPTION`);
  - expiração/limpeza da tabela `revoked_tokens`.
- **Stubs que retornam exatamente o que foi enviado:** alguns doubles em `POST`/`PUT`/`PATCH` montam a entidade de retorno com os mesmos dados recebidos (`(id, d) => makeCat({ id, ...d })`). Se houver divergência entre o que o service envia e o que o banco realmente persiste, o teste pode passar sem detectar.
- **Fluxo de token revogado em duas chamadas:** hoje verifica-se `revokedTokens.has(jti)` diretamente no `Set`, sem fazer uma segunda requisição HTTP usando o token revogado para confirmar o `401 TOKEN_INVALID`.
- **Rota `createTestApp.js` descoberta pelo `node --test`:** por estar dentro de `test/`, o `node --test` executa o arquivo como um módulo vazio (0 testes, passa em verde). Não quebra nada, mas aparece na saída do runner.
- **Mapeamento de `bootstrap.js` não exercitado:** os testes constroem o app via `createTestApp` em vez de importar `src/bootstrap/bootstrap.js` (que lê `certs/ca.pem`). Erros apenas no wiring de `bootstrap.js` (ou rotas `/docs` e `/openapi.yaml`) não seriam pegos aqui.
