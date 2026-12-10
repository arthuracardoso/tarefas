# Tarefas

Quadro local, no estilo Trello, para acompanhar tarefas e features de projetos de software. Roda no Docker e pode ser instalado como aplicativo do Windows pelo Edge ou pelo Chrome.

## O que faz

- Quadro de **tarefas** em três colunas, com arrastar e soltar.
- Quadro de **features** por fase: `backlog`, `specify`, `design`, `tasks`, `execute`, `review` e `done`.
- Cada feature guarda spec, design, branch, PR, prioridade, área e datas.
- Filtros por projeto, por tipo (trabalho ou pessoal) e busca por título ou código.
- **CLI** para ler e atualizar o quadro pelo terminal, usada também por um agente de IA (Claude Code).
- Script de backup que mantém as 14 cópias mais recentes.

## Tecnologias

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript (o Node 24 executa os `.ts` da API direto) |
| API | Fastify, com validação por JSON Schema |
| Banco | PostgreSQL 17 |
| Interface | React 19 e Vite |
| Execução | Docker, com build em duas etapas, e Docker Compose |

```text
navegador  ->  app (Fastify: tela e API)  ->  db (PostgreSQL)
terminal   ->  CLI  ------------------------>  db
```

## Como rodar

Requisito: Docker Desktop.

1. Clone o repositório:

   ```powershell
   git clone https://github.com/arthuracardoso/tarefas.git
   ```

2. Entre na pasta e copie `.env.example` para `.env`. Troque a senha nas duas linhas em que ela aparece, usando apenas letras e números.

3. Suba os serviços:

   ```powershell
   docker compose up -d --build
   ```

4. Crie as tabelas (só na primeira vez):

   ```powershell
   docker compose cp db db:/tmp/sql
   ```

   ```powershell
   docker compose exec db psql -U tasks -d tasks -f /tmp/sql/001_init.sql -f /tmp/sql/002_seed.sql -f /tmp/sql/003_features.sql -f /tmp/sql/004_feature_details.sql  -f /tmp/sql/005_task_tag.sql
   ```

5. Abra http://localhost:3333

O arquivo `db/002_seed.sql` cria os projetos iniciais; ajuste os nomes antes do passo 4, se quiser.

### Instalar como aplicativo

No Edge: `⋯` > Mais ferramentas > Aplicativos > Instalar este site como um aplicativo. Com o Docker Desktop configurado para iniciar com o Windows, o quadro fica disponível pelo ícone, sem terminal.

## CLI

Requer Node 24 ou mais recente:

```powershell
npm ci
```

```powershell
npx tsx --env-file=.env src/cli.ts list
```

| Comando | O que faz |
|---|---|
| `list [feature ou projeto]` | tarefas abertas |
| `show <tarefa ou feature>` | detalhes |
| `add <projeto ou feature> "<título>"` | cria tarefa |
| `start <tarefa>` / `done <tarefa>` | muda o status |
| `note <tarefa> "<texto>" [commit]` | registra a verificação e o commit |
| `features` | features não concluídas |
| `tag <tarefa> <projeto>` | marca o projeto a que a tarefa se refere |

## API

| Método e rota | O que faz |
|---|---|
| `GET /projects` | lista os projetos |
| `GET`, `POST /tasks` | lista e cria tarefas |
| `PATCH`, `DELETE /tasks/:id` | altera e apaga uma tarefa |
| `GET`, `POST /features` | lista e cria features |
| `PATCH /features/:id` | altera uma feature |

As mesmas rotas respondem com o prefixo `/api`, que é o usado pela interface.

## Desenvolvimento

O serviço `app` ocupa a porta 3333; pare-o antes:

```powershell
docker compose stop app
```

```powershell
npm run dev
```

Em outro terminal:

```powershell
npm --prefix web ci
```

```powershell
npm --prefix web run dev
```

A interface de desenvolvimento abre em http://localhost:5173.

## Limitações

- Não há login: o projeto é para uso local, e as portas só aceitam conexões do próprio computador.
- Ainda não há testes automatizados.

## Como foi feito

Projeto de estudo, construído em fases. Escrevi o código com explicações e revisão do Claude Code; o quadro no estilo Trello foi escrito por ele a meu pedido.
