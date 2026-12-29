# Guia Completo: Como Executar com Docker e Entender a Rede do Compose

Este guia explica passo a passo como executar o **To-Do List Platform — Backend** usando **Docker** e **Docker Compose** no **Linux**, **Windows** e **macOS**. Além dos comandos, ele apresenta de forma didática dois conceitos fundamentais de redes que explicam como os contêineres se comunicam entre si e com a sua máquina:

1. A semelhança entre uma **rede `bridge` do Docker Compose** e um **roteador doméstico** (incluindo **NAT** e *port forwarding*).
2. Como o **DNS interno** funciona dentro dessa rede virtual criada pelo Docker Compose.

---

## Sumário

- [Guia Completo: Como Executar com Docker e Entender a Rede do Compose](#guia-completo-como-executar-com-docker-e-entender-a-rede-do-compose)
  - [Sumário](#sumário)
  - [1. Visão geral do ambiente Docker](#1-visão-geral-do-ambiente-docker)
  - [2. Pré-requisitos por sistema operacional](#2-pré-requisitos-por-sistema-operacional)
    - [Linux](#linux)
    - [Windows](#windows)
    - [macOS](#macos)
  - [3. Passo a passo para executar o projeto](#3-passo-a-passo-para-executar-o-projeto)
    - [3.1. Clonar o repositório](#31-clonar-o-repositório)
    - [3.2. Criar o arquivo `.env`](#32-criar-o-arquivo-env)
    - [3.3. Subir os contêineres](#33-subir-os-contêineres)
    - [3.4. Verificar se tudo está funcionando](#34-verificar-se-tudo-está-funcionando)
  - [4. Comandos úteis do dia a dia](#4-comandos-úteis-do-dia-a-dia)
  - [5. Conceitos de rede: roteador doméstico vs. rede `bridge` do Compose](#5-conceitos-de-rede-roteador-doméstico-vs-rede-bridge-do-compose)
    - [5.1. O que acontece quando você roda `docker compose up`](#51-o-que-acontece-quando-você-roda-docker-compose-up)
    - [5.2. A analogia com o roteador da sua casa](#52-a-analogia-com-o-roteador-da-sua-casa)
    - [5.3. O que é NAT e como ele atua aqui](#53-o-que-é-nat-e-como-ele-atua-aqui)
    - [5.4. Por que o MySQL (`todo-db`) não expõe portas?](#54-por-que-o-mysql-todo-db-não-expõe-portas)
  - [6. Como o DNS funciona na rede virtual do Docker Compose](#6-como-o-dns-funciona-na-rede-virtual-do-docker-compose)
    - [6.1. O conceito básico de DNS](#61-o-conceito-básico-de-dns)
    - [6.2. O servidor DNS embutido do Docker (`127.0.0.11`)](#62-o-servidor-dns-embutido-do-docker-1270011)
    - [6.3. Passo a passo: como a API encontra o banco pelo nome `todo-db`](#63-passo-a-passo-como-a-api-encontra-o-banco-pelo-nome-todo-db)
    - [6.4. Como o Compose resolve nomes externos (internet)](#64-como-o-compose-resolve-nomes-externos-internet)
    - [6.5. Testando a rede e o DNS na prática](#65-testando-a-rede-e-o-dns-na-prática)
  - [7. Problemas comuns e soluções](#7-problemas-comuns-e-soluções)

---

## 1. Visão geral do ambiente Docker

O arquivo `docker-compose.yml` deste projeto orquestra três serviços:

| Serviço | Imagem / Origem | Função | Comportamento esperado |
| --- | --- | --- | --- |
| `todo-db` | `mysql:8.4` | Banco de dados MySQL. Na primeira inicialização (volume vazio), executa `src/database/01-tabelas.sql` e `02-procedures.sql`. | `Up (healthy)` |
| `todo-certs` | `mysql:8.4` | Serviço auxiliar que copia apenas o certificado público `ca.pem` gerado pelo MySQL para o volume `certs`. | `Exited (0)` |
| `todo-api` | Build do `Dockerfile` (`node:24-alpine`) | API REST em Node.js/Express rodando na porta `3000` (com usuário não-root `node`). | `Up` |

E utiliza dois volumes nomeados:

- **`todo-dados`**: persiste os dados do MySQL em `/var/lib/mysql`, mesmo se os contêineres forem removidos com `docker compose down`.
- **`certs`**: compartilha apenas o arquivo `ca.pem` com a API (montado como somente leitura em `/app/certs:ro`), para que `src/database/pool.js` estabeleça uma conexão criptografada via **TLS** com o MySQL sem acessar os arquivos do banco.

> **Importante:** você **não** precisa instalar Node.js nem MySQL diretamente na sua máquina para rodar o projeto. Tudo roda isolado dentro dos contêineres.

---

## 2. Pré-requisitos por sistema operacional

Em todos os sistemas, você precisa de:
- **Git** (para clonar o repositório)
- **Docker** com o plugin **Docker Compose** (`docker compose`, com espaço — versão V2)

### Linux

No Linux, o Docker roda nativamente sobre o kernel do sistema (sem máquina virtual intermediária).

1. **Instale o Docker Engine e o Compose Plugin** seguindo a documentação oficial da sua distribuição (Ubuntu, Debian, Fedora, Arch, etc.):
   - [Install Docker Engine on Linux](https://docs.docker.com/engine/install/)
2. **Permissão sem `sudo` (recomendado):** adicione seu usuário ao grupo `docker` para não precisar digitar `sudo` antes de cada comando:
   ```bash
   sudo usermod -aG docker $USER
   ```
   Em seguida, encerre e reabra sua sessão (ou rode `newgrp docker`) para aplicar a alteração.
3. **Inicie o serviço** (caso não esteja rodando):
   ```bash
   sudo systemctl enable --now docker
   ```
4. **Confirme a instalação:**
   ```bash
   docker --version
   docker compose version
   ```

> **Dica (Linux):** se você usar Docker Desktop no Linux em vez do Docker Engine, certifique-se de que o aplicativo está aberto.

### Windows

No Windows, contêineres Linux precisam de um kernel Linux. Por isso, o **Docker Desktop** utiliza o **WSL 2** (*Windows Subsystem for Linux 2*) por baixo dos panos.

1. **Ative o WSL 2** (abra o PowerShell como Administrador):
   ```powershell
   wsl --install
   ```
   Reinicie o computador se solicitado.
2. **Instale o Docker Desktop para Windows:**
   - [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
   - Durante a instalação, mantenha marcada a opção **"Use WSL 2 instead of Hyper-V"**.
3. **Abra o Docker Desktop** e aguarde o ícone na bandeja do sistema indicar que o motor está em execução (*Engine running*).
4. **Confirme a instalação** no PowerShell, Prompt de Comando ou terminal do WSL:
   ```powershell
   docker --version
   docker compose version
   ```

> **Dica de desempenho (Windows):** embora o projeto funcione dentro de `C:\Users\...`, se você já utiliza o WSL 2 no dia a dia, clonar o projeto dentro do sistema de arquivos do Linux (ex.: `~/projetos/todolist_platform_backend`) torna o build e o I/O de arquivos mais rápidos.

### macOS

No macOS (tanto chips Apple Silicon M1/M2/M3/M4 quanto Intel), o **Docker Desktop** executa uma máquina virtual Linux leve para rodar os contêineres.

1. **Instale o Docker Desktop para Mac** (escolha a versão correta: *Apple Silicon* ou *Intel*):
   - [Docker Desktop for Mac](https://docs.docker.com/desktop/setup/install/mac-install/)
   - Alternativa via Homebrew:
     ```bash
     brew install --cask docker
     ```
2. **Abra o Docker Desktop** pela pasta *Applications* e conclua a configuração inicial até aparecer *Engine running*.
3. **Confirme a instalação** no Terminal:
   ```bash
   docker --version
   docker compose version
   ```

---

## 3. Passo a passo para executar o projeto

### 3.1. Clonar o repositório

O comando funciona de forma idêntica no **Linux**, **Windows (PowerShell/WSL)** e **macOS**:

```bash
git clone <URL_DO_REPOSITORIO>
cd todolist_platform_backend
```

### 3.2. Criar o arquivo `.env`

O projeto inclui um arquivo modelo chamado `.env.example` com os nomes das variáveis necessárias. Copie-o para um novo arquivo chamado `.env` na raiz do projeto:

- **Linux / macOS / WSL / Git Bash:**
  ```bash
  cp .env.example .env
  ```
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```

Abra o `.env` no seu editor e preencha os valores:

```env
DB_HOST=todo-db
DB_PORT=3306
DB_USER=root
DB_NAME=todo_qualquer
DB_PASSWORD=uma_senha_forte_sem_espacos
JWT_SECRET=uma_chave_secreta_forte_e_aleatoria
```

| Variável | Valor / Observação |
| --- | --- |
| `DB_HOST` | Use **`todo-db`**. Esse é o nome do serviço no `docker-compose.yml` (veja a [Seção 6](#6-como-o-dns-funciona-na-rede-virtual-do-docker-compose) para entender por quê). |
| `DB_PORT` | `3306` (porta padrão do MySQL dentro da rede interna do Compose). |
| `DB_USER` | `root` (para desenvolvimento local). |
| `DB_NAME` | Deve ser **`todo_qualquer`**, pois é o mesmo nome usado pelos scripts SQL em `src/database/`. |
| `DB_PASSWORD` | Define a senha do usuário `root` na primeira inicialização do volume. **Evite espaços, aspas e o caractere `$`**. |
| `JWT_SECRET` | Segredo usado para assinar e verificar os tokens JWT. |

> **Atenção:** o `.env` contém dados sensíveis e está listado no `.gitignore` e no `.dockerignore` — ele não deve ser enviado ao Git nem copiado para dentro da imagem Docker.

### 3.3. Subir os contêineres

Na raiz do projeto (onde está o `docker-compose.yml`), execute:

```bash
docker compose up -d --build
```

O que cada flag significa:
- `up`: cria a rede, os volumes e inicia os serviços.
- `-d` (*detached*): roda os contêineres em segundo plano, liberando o seu terminal.
- `--build`: constrói a imagem da API a partir do `Dockerfile` (necessário na primeira vez e sempre que o código mudar).

Na **primeira execução**, o comando demora um pouco mais porque baixa as imagens `node:24-alpine` e `mysql:8.4`, instala as dependências de produção (`npm ci --omit=dev`), inicializa o banco e gera o certificado TLS.

### 3.4. Verificar se tudo está funcionando

Acompanhe o estado dos contêineres:

```bash
docker compose ps -a
```

O resultado esperado é:
- `todo-db` → `Up (healthy)`
- `todo-certs` → `Exited (0)` *(normal: ele só copia o certificado `ca.pem` e encerra)*
- `todo-api` → `Up`

Agora teste no navegador (ou via `curl`):

1. **Health Check da API + conexão com o MySQL:**
   [http://localhost:3000/api/health](http://localhost:3000/api/health)

   Resposta esperada (`200 OK`):
   ```json
   { "status": "healthy", "database": "connected" }
   ```

2. **Documentação interativa (Swagger UI):**
   [http://localhost:3000/docs](http://localhost:3000/docs)

---

## 4. Comandos úteis do dia a dia

| Comando | O que faz |
| --- | --- |
| `docker compose ps -a` | Lista todos os serviços (inclusive os já encerrados, como `todo-certs`). |
| `docker compose logs -f todo-api` | Acompanha os logs da API em tempo real (`Ctrl+C` para sair). |
| `docker compose logs -f todo-db` | Acompanha os logs do MySQL. |
| `docker compose up -d --build` | Reconstrói a imagem da API após alterar código em `src/`. |
| `docker compose exec todo-db mysql -u root -p todo_list` | Abre o terminal interativo do MySQL dentro do contêiner. |
| `docker compose restart todo-api` | Reinicia apenas o contêiner da API. |
| `docker compose down` | Para e remove os contêineres e a rede virtual, **mantendo os dados** no volume `todo-dados`. |
| `docker compose down -v` | Para e remove contêineres, rede **e volumes** (**apaga todos os dados do banco**). |

---

## 5. Conceitos de rede: roteador doméstico vs. rede `bridge` do Compose

### 5.1. O que acontece quando você roda `docker compose up`

Mesmo sem declarar uma seção `networks:` no `docker-compose.yml`, o Docker Compose cria automaticamente uma **rede virtual do tipo `bridge`** exclusiva para o projeto (geralmente chamada `<nome-da-pasta>_default`, como `todolist_platform_backend_default`).

Todos os serviços definidos no arquivo (`todo-api`, `todo-certs` e `todo-db`) são conectados a essa mesma rede virtual.

### 5.2. A analogia com o roteador da sua casa

A maneira mais fácil de entender uma rede `bridge` do Docker Compose é compará-la ao **roteador Wi-Fi da sua casa**:

| Na sua casa (roteador doméstico) | No Docker Compose (rede `bridge`) |
| --- | --- |
| **O roteador** cria uma rede local privada (ex.: `192.168.1.0/24`). | **A interface `bridge` do Docker** cria uma rede virtual privada (ex.: `172.18.0.0/16`). |
| **Os dispositivos** (celular, notebook, TV) conectam-se ao roteador e ganham IPs privados. | **Os contêineres** (`todo-api`, `todo-db`) conectam-se à rede virtual e ganham IPs privados. |
| O roteador tem um **IP de gateway** (ex.: `192.168.1.1`) para ligar a rede local ao mundo externo. | A bridge tem um **IP de gateway** (ex.: `172.18.0.1`) que faz a ponte com a rede do seu computador (host). |
| Os dispositivos dentro de casa **se enxergam diretamente** pela rede local. | Os contêineres na mesma rede do Compose **se enxergam diretamente**. |
| Pessoas da internet **não conseguem** acessar diretamente seu notebook dentro da rede local. | Sua máquina (ou a rede externa) **não consegue** acessar um contêiner diretamente, a menos que uma porta seja publicada. |
| **Port Forwarding** no roteador redireciona uma porta externa para um aparelho interno. | **`ports: - "3000:3000"`** no Compose redireciona a porta `3000` do host para a porta `3000` do contêiner `todo-api`. |

```mermaid
flowchart LR
    subgraph EXT["Sua máquina (Host) / Rede externa"]
        USER["Navegador / Postman\nlocalhost:3000"]
        NET["Internet"]
    end

    subgraph ROUTER["Rede bridge do Docker Compose (tipo roteador doméstico)"]
        GW["Bridge / Gateway + NAT\n(ex.: 172.18.0.1)\nPorta publicada: 3000 → todo-api:3000"]
        API["Contêiner: todo-api\nIP privado (ex.: 172.18.0.3)\nPorta interna: 3000"]
        DB["Contêiner: todo-db\nIP privado (ex.: 172.18.0.2)\nPorta interna: 3306 (não publicada)"]
    end

    USER -->|"Porta 3000"| GW
    GW -->|"Port Forwarding (DNAT)"| API
    API -->|"Rede interna + TLS\ntodo-db:3306"| DB
    API -.->|"Saída (SNAT / Masquerading)"| GW
    GW -.->|"IP do host"| NET
```

### 5.3. O que é NAT e como ele atua aqui

**NAT** (*Network Address Translation* — Tradução de Endereços de Rede) é o mecanismo que o roteador (ou a rede `bridge` do Docker) usa para **reescrever o endereço IP e/ou porta** dos pacotes que atravessam a fronteira entre a rede privada e a rede externa.

No Docker Compose, o NAT trabalha em dois sentidos:

1. **NAT de saída (*SNAT / Masquerading*) — de dentro para fora:**
   - Na sua casa, seu celular tem um IP privado (ex.: `192.168.1.15`), mas o provedor só entrega **um IP público** para a sua residência. Quando o celular acessa um site, o roteador troca o IP de origem do pacote pelo IP público da casa, anota a conexão em uma tabela e, quando a resposta volta, entrega para o celular certo.
   - No Docker, acontece o mesmo: se um contêiner precisa fazer uma requisição para a internet (por exemplo, baixar pacotes ou chamar uma API externa), o Docker troca o IP privado do contêiner pelo IP da sua máquina host e depois devolve a resposta ao contêiner correto.

2. **NAT de entrada (*DNAT / Port Forwarding*) — de fora para dentro:**
   - No `docker-compose.yml`, o serviço `todo-api` declara:
     ```yaml
     ports:
       - "3000:3000"
     ```
     O formato é **`"PORTA_DO_HOST:PORTA_DO_CONTEINER"`**.
   - Isso cria uma regra de encaminhamento de porta (igual ao *Port Forwarding* de um roteador doméstico): tudo que chegar em `localhost:3000` na sua máquina é traduzido e encaminhado para `todo-api:3000` dentro da rede virtual.

### 5.4. Por que o MySQL (`todo-db`) não expõe portas?

Se você olhar o `docker-compose.yml`, vai notar que o `todo-db` **não tem** a chave `ports:`.

Isso é intencional e melhora a segurança:
- A porta `3306` do MySQL só está acessível **dentro da rede virtual** do Compose.
- A API (`todo-api`) consegue se conectar ao `todo-db` normalmente porque os dois estão conectados ao mesmo "roteador virtual".
- Do lado de fora (sua rede local ou outras aplicações no seu computador), o banco fica invisível e protegido contra acessos diretos.

> **E quando você precisar acessar o banco?** Use `docker compose exec todo-db mysql -u root -p todo_list` para abrir o cliente MySQL diretamente dentro do contêiner.

---

## 6. Como o DNS funciona na rede virtual do Docker Compose

### 6.1. O conceito básico de DNS

Computadores e contêineres se comunicam usando **endereços IP** (números como `172.18.0.2`), não nomes. O **DNS** (*Domain Name System*) funciona como uma **agenda de contatos** da rede: você pergunta por um nome legível (como `google.com` ou `todo-db`), e o servidor DNS responde com o número de IP correspondente.

### 6.2. O servidor DNS embutido do Docker (`127.0.0.11`)

Quando você usa uma **rede definida pelo usuário** — que é exatamente o tipo de rede `bridge` que o Docker Compose cria automaticamente —, o Docker ativa um **servidor DNS embutido** no endereço interno `127.0.0.11` dentro de cada contêiner.

Esse servidor DNS conhece automaticamente o **nome de cada serviço** declarado no `docker-compose.yml` e sabe qual é o IP privado atual de cada um.

> **Por que isso é tão útil?** Porque os IPs privados dos contêineres são dinâmicos: se você derrubar e subir o `todo-db`, ele pode receber outro IP (ex.: de `172.18.0.2` para `172.18.0.5`). Com o DNS interno, você **nunca precisa fixar um IP** no `.env` — basta configurar `DB_HOST=todo-db`.

### 6.3. Passo a passo: como a API encontra o banco pelo nome `todo-db`

Quando a aplicação Node.js inicia e `src/database/pool.js` tenta abrir a conexão com `DB_HOST=todo-db`:

```mermaid
sequenceDiagram
    participant API as Contêiner todo-api
    participant DNS as DNS interno do Docker (127.0.0.11)
    participant DB as Contêiner todo-db (172.18.0.2)

    API->>DNS: "Qual é o IP de todo-db?"
    DNS->>DNS: Consulta mapa de serviços da rede Compose
    DNS-->>API: "172.18.0.2"
    API->>DB: Conexão TCP na porta 3306 + handshake TLS (ca.pem)
    DB-->>API: Conexão estabelecida
```

1. A API lê `DB_HOST=todo-db` do arquivo `.env`.
2. O sistema operacional dentro do contêiner consulta o arquivo `/etc/resolv.conf`, que aponta para `127.0.0.11` (o DNS embutido do Docker).
3. O DNS interno encontra o serviço `todo-db` na mesma rede virtual e devolve seu IP privado atual (por exemplo, `172.18.0.2`).
4. O driver `mysql2` abre a conexão TCP para `172.18.0.2:3306` validando o certificado TLS com `/app/certs/ca.pem`.

> **Importante:** o DNS por nome de serviço só funciona em redes **criadas pelo usuário** (como a rede criada pelo Docker Compose). Na rede `bridge` padrão antiga do Docker (`docker run` sem `--network`), os contêineres não se resolvem por nome automaticamente.

### 6.4. Como o Compose resolve nomes externos (internet)

Se um contêiner pedir um nome que **não** pertence à rede do Compose (por exemplo, `api.github.com`):

1. O contêiner pergunta ao DNS interno (`127.0.0.11`).
2. O `127.0.0.11` verifica que não existe nenhum serviço com esse nome na rede virtual.
3. Ele encaminha a consulta para o servidor DNS configurado no seu computador/host (por exemplo, o do seu roteador doméstico, `8.8.8.8` ou `1.1.1.1`).
4. A resposta volta para o contêiner, permitindo o acesso à internet normalmente.

### 6.5. Testando a rede e o DNS na prática

Com os contêineres rodando, você pode inspecionar a rede criada pelo Compose e ver o DNS funcionando:

```bash
# Lista as redes do Docker (procure a terminada em _default)
docker network ls

# Inspeciona a rede para ver os IPs atribuídos a cada contêiner
docker network inspect todolist_platform_backend_default

# Consulta o DNS interno a partir do contêiner da API
docker compose exec todo-api cat /etc/resolv.conf
docker compose exec todo-api nslookup todo-db
```

*(Se o nome da pasta do projeto for diferente no seu computador, substitua `todolist_platform_backend_default` pelo nome exibido em `docker network ls`.)*

---

## 7. Problemas comuns e soluções

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| `Cannot connect to the Docker daemon` | Docker não está em execução. | No Windows/macOS, abra o **Docker Desktop**. No Linux, rode `sudo systemctl start docker`. |
| `permission denied while trying to connect to the Docker daemon socket` (Linux) | Usuário não faz parte do grupo `docker`. | Execute `sudo usermod -aG docker $USER`, faça logout/login (ou `newgrp docker`). |
| `port is already allocated` (porta `3000`) | Outra aplicação já está usando a porta `3000`. | Encerre o outro processo ou altere o mapeamento em `docker-compose.yml` para algo como `"3001:3000"` e acesse `http://localhost:3001`. |
| `todo-api` não conecta ao MySQL (`ECONNREFUSED` ou `ENOTFOUND`) | `DB_HOST` incorreto no `.env`. | Confirme que `DB_HOST=todo-db` (e não `localhost` ou `127.0.0.1`, pois dentro do contêiner `localhost` é o próprio `todo-api`!). |
| Erro de senha ou banco inexistente | `.env` alterado depois da criação inicial do volume `todo-dados`. | Os scripts SQL e a senha do `root` só são aplicados quando o volume está vazio. Para recriar do zero (**apagando os dados**), rode `docker compose down -v` e depois `docker compose up -d --build`. |
| Alterações no código não refletem na API | A imagem Docker guarda uma cópia do código no momento do build. | Rode `docker compose up -d --build` para reconstruir a imagem com as novas alterações. |
