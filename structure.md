# STRUCTURE.md — Guia de arquitetura, regras e continuidade do Projeto Decatlo

> **Leitura obrigatória para qualquer IA ou pessoa antes de alterar o projeto.**
>
> Este documento registra a estrutura e as regras funcionais existentes no repositório analisado. Seu objetivo é impedir que uma implementação futura substitua, simplifique ou descarte funcionalidades já construídas. Ele complementa o código; não o substitui. Quando houver divergência, confira a implementação atual e atualize este documento junto com a mudança.

## 1. Instruções obrigatórias para agentes de IA

Antes de começar qualquer tarefa:

1. Leia este `structure.md`, `AGENTS.md`, `README.md` e, quando pertinente, `CHANGELOG.md`.
2. Inspecione os arquivos atuais relacionados à tarefa. Não confie apenas neste documento, em conversas anteriores ou em suposições sobre Next.js/Prisma.
3. Leia a documentação da versão instalada do Next.js em `node_modules/next/dist/docs/` antes de alterar APIs, roteamento, renderização ou convenções do framework. O projeto usa Next.js 16.3.0; não aplique automaticamente padrões de versões antigas.
4. Preserve as funcionalidades, os contratos de API, os nomes dos campos, os estados de jogo, os relacionamentos e a compatibilidade com dados existentes.
5. Faça mudanças incrementais e localizadas. Não reescreva componentes, contextos, rotas ou módulos inteiros quando uma alteração pontual for suficiente.
6. Não remova funcionalidades existentes para resolver um problema diferente. Se uma remoção ou mudança incompatível for realmente necessária, explique o impacto e solicite confirmação antes de executá-la.
7. Não substitua dados reais por mocks, não volte a usar dados estáticos onde já existe integração com Prisma/API e não crie uma segunda fonte de verdade para o mesmo estado.
8. Não altere o schema Prisma sem avaliar a necessidade de migration. Toda mudança de schema deve incluir migration versionada em `prisma/migrations/` e atualização do cliente gerado.
9. Não edite manualmente arquivos gerados em `app/generated/prisma/`. Eles são produzidos por `npx prisma generate`.
10. Preserve `.env`, dados do banco, `public/media` e demais arquivos persistentes durante deploys e atualizações.
11. Não afirme que executou lint, build, testes, migration ou validação se não executou de fato. Informe claramente o que foi verificado e o que ficou pendente.
12. Ao concluir, atualize este documento e o `CHANGELOG.md` quando a alteração modificar arquitetura, regras funcionais, banco, API, implantação ou comportamento relevante.

### Regras de Git e segurança

- Não enviar diretamente para `main`, salvo autorização explícita. Trabalhar em branch própria e abrir Pull Request.
- Nunca versionar `node_modules`, `.next`, `.env`, `.env.local`, tokens, senhas ou chaves.
- Não colocar segredos no código. Configurar variáveis no ambiente de cada instalação.
- Nunca expor `BUTTON_DEVICE_TOKEN` ou credenciais do banco em logs, documentação pública ou respostas da API.

## 2. Visão geral do sistema

O Decatlo é uma aplicação web para administrar competições de perguntas e respostas, com partidas controladas por um apresentador e uma tela pública (telão). Também possui cadastro de perguntas, usuários, permissões, auditoria, campeonatos, equipes, chaveamento e suporte de comunicação para botoeiras físicas.

### Stack identificada no repositório

- Next.js `16.3.0` com App Router.
- React `19.2.8` e TypeScript.
- Tailwind CSS 4 (`@tailwindcss/postcss`).
- PostgreSQL.
- Prisma `7.9.1`, com adapter `@prisma/adapter-pg`.
- NextAuth `5.0.0-beta.32` para autenticação.
- Zod para validação.
- Socket.IO `4.8.4` para sincronização em tempo real e eventos de botoeira.
- PM2 por meio de `ecosystem.config.js` para manter o processo em execução.

## 3. Estrutura de diretórios

```text
app/
  api/
    auth/[...nextauth]/       # Endpoints do NextAuth
    auditoria/                # Consulta e operações de auditoria
    campeonatos/              # Campeonatos, equipes, chaveamento e mídias
    dashboard/                # Indicadores do dashboard
    jogo/                     # Estado/configuração geral do jogo
    partidas/                 # CRUD, estado, finalização e controle de partidas
    perguntas/                # CRUD e importação CSV
    usuario/                  # Perfil e senha do usuário logado
    usuarios/                 # Administração de usuários
  area-usuario/               # Área de usuário com acesso ao telão e perfil
  dashboard/                  # Interface administrativa
    auditoria/
    campeonatos/
    gerenciamento-perguntas/
    partidas/
    usuarios/
  login/                      # Login
  logout/                     # Encerramento de sessão/fluxo de saída
  telao/                      # Telão público e páginas por partida
components/
  auth/                       # Componentes de autenticação/sessão
  dashboard/                  # Estrutura compartilhada do dashboard
  login/                      # Identidade visual do login
  perfil/                     # Componentes de perfil
  perguntas/                  # Formulário de perguntas
  telao/                      # Mascote, placar, cronômetro, questão e tela final
  usuarios/                   # Componentes de administração de usuários
contexts/
  GameContext.tsx             # Estado e regras da partida no cliente
  UserContext.tsx             # Contexto de usuário
hooks/
  useGameSync.ts              # Comunicação Socket.IO entre controle e telão
  usePerfil.ts
  useSessionTimeout.ts
  useUsuarios.ts
lib/
  api-response.ts             # Formato padronizado de respostas da API
  auditoria.ts                # Registro centralizado de auditoria
  auth.ts / auth.config.ts    # Configuração de autenticação
  autorizacao.ts              # Proteção de páginas por permissão
  permissions.ts              # Catálogo de permissões
  prisma.ts                   # Instância Prisma com adapter PostgreSQL
  validations/                # Schemas Zod
prisma/
  migrations/                 # Histórico versionado de alterações do banco
  schema.prisma               # Modelo atual do banco
  seed.ts                     # Roles, permissões e administrador inicial
public/
  media/campeonatos/          # Vídeos dos mascotes por campeonato/equipe
  media/partidas/             # Vídeos de vitória específicos de cada partida
  modelos/                    # Arquivos-modelo, incluindo CSV de perguntas
  videos/                     # Mídias padrão/legadas usadas como fallback
server.js                     # Servidor HTTP customizado Next.js + Socket.IO
ecosystem.config.js          # Configuração PM2
```

> As pastas `app/generated/prisma/` e `node_modules/` são geradas. Não são locais para implementar regras de negócio.

## 4. Rotas e módulos da aplicação

### Interface

| Caminho | Responsabilidade |
|---|---|
| `/login` | Autenticação |
| `/dashboard` | Painel administrativo |
| `/dashboard/campeonatos` | Listar campeonatos |
| `/dashboard/campeonatos/novo` | Criar campeonato e equipes iniciais |
| `/dashboard/campeonatos/[id]` | Gerenciar campeonato, equipes, vídeos, chaveamento e partidas |
| `/dashboard/partidas` | Listar partidas agrupadas por campeonato e partidas avulsas |
| `/dashboard/partidas/nova` | Configurar e criar uma partida |
| `/dashboard/partidas/[id]` | Detalhes e opções de uma partida |
| `/dashboard/partidas/[id]/controle` | Painel do apresentador/controlador |
| `/dashboard/partidas/[id]/imprimir` | Versão para impressão da partida |
| `/dashboard/gerenciamento-perguntas` | Gerenciar, filtrar, importar e imprimir perguntas |
| `/dashboard/cadastro-perguntas` | Cadastro de pergunta |
| `/dashboard/usuarios` | Gerenciar usuários |
| `/dashboard/auditoria` | Consultar histórico de auditoria |
| `/dashboard/perfil` | Perfil do usuário autenticado |
| `/area-usuario` | Área restrita do usuário comum |
| `/area-usuario/perfil` | Perfil do usuário comum |
| `/telao` | Listagem/entrada no telão |
| `/telao/[id]` | Telão de uma partida específica |

### API — principais endpoints identificados

| Endpoint | Métodos encontrados | Finalidade |
|---|---|---|
| `/api/auth/[...nextauth]` | NextAuth | Autenticação |
| `/api/campeonatos` | GET, POST | Listar e criar campeonatos |
| `/api/campeonatos/[id]` | GET, PATCH | Consultar e atualizar campeonato |
| `/api/campeonatos/[id]/equipes` | POST, PATCH | Criar/atualizar equipes |
| `/api/campeonatos/[id]/chaveamento` | POST, PATCH | Gerar e editar confrontos/resultados |
| `/api/partidas/[id]/midia` | POST | Upload dos vídeos de vitória de cada equipe na partida |
| `/api/campeonatos/[id]/equipes/[equipeId]/midia` | POST | Upload somente do vídeo do mascote |
| `/api/partidas` | GET, POST | Listar e criar partidas |
| `/api/partidas/[id]` | GET | Consultar partida e dados relacionados |
| `/api/partidas/[id]/estado` | PATCH | Persistir estado e pontuação da partida |
| `/api/partidas/[id]/finalizar` | PUT | Endpoint de finalização legado/alternativo; revisar antes de reutilizar |
| `/api/jogo` | GET, PUT | Estado/configuração geral do jogo |
| `/api/perguntas` | GET, POST | Consultar e criar perguntas |
| `/api/perguntas/[id]` | GET, PUT, DELETE | Consultar, editar e excluir pergunta |
| `/api/perguntas/importar-csv` | POST | Importar perguntas em lote via CSV |
| `/api/usuarios` | GET, POST | Listar e criar usuários |
| `/api/usuarios/[id]` | GET, PUT, DELETE | Consultar, editar e excluir usuário |
| `/api/usuario/perfil` | GET, PATCH | Consultar e atualizar o próprio perfil |
| `/api/usuario/senha` | PATCH | Alterar senha |
| `/api/auditoria` | GET, POST | Consultar e registrar eventos de auditoria |
| `/api/dashboard` | GET | Dados do dashboard |

As rotas usam o formato padronizado de resposta definido em `lib/api-response.ts`. Antes de adicionar endpoint, confira o padrão existente e mantenha os mesmos formatos de sucesso/erro.

## 5. Banco de dados e relacionamentos

O schema oficial está em `prisma/schema.prisma`. O banco é PostgreSQL e o cliente Prisma é gerado em `app/generated/prisma`.

### Modelos existentes

- `User`: usuários, NIP, email, hash de senha, estado ativo e role.
- `Role`: perfis de acesso.
- `Permission`: permissões individuais.
- `RolePermission`: associação N:N entre perfis e permissões.
- `Pergunta`: assunto, tipo, enunciado, resposta correta e explicação.
- `Alternativa`: alternativas de perguntas objetivas.
- `Partida`: configuração, estado atual, equipes, cronômetro e placar.
- `PartidaPergunta`: perguntas selecionadas para uma partida e sua ordem.
- `PartidaResposta`: resultado e pontos de cada resposta registrada.
- `AuditLog`: histórico de ações relevantes.
- `Campeonato`: dados gerais, formato e status; não armazena vídeos gerais.
- `Equipe`: equipes do campeonato, posição, cor, logo e vídeo do mascote.
- `Confronto`: fase, ordem, equipes, vencedor e ligação para o próximo confronto.

### Relacionamentos importantes

- `Campeonato` possui várias `Equipe`, `Confronto` e `Partida`.
- `Equipe` pertence a um `Campeonato`.
- `Confronto` pertence a um `Campeonato`, pode ter duas equipes, um vencedor e um próximo confronto.
- `Partida` pode ser avulsa ou estar ligada a um `Campeonato` e a um `Confronto`.
- `Partida` pode referenciar os cadastros das equipes A e B, mas também conserva `equipe1` e `equipe2` como nomes usados na partida.
- `Partida` tem várias `PartidaPergunta` e `PartidaResposta`.
- `Pergunta` não deve ser apagada se estiver referenciada por uma partida quando a regra de integridade impedir a exclusão (`onDelete: Restrict`).
- A exclusão de campeonato remove equipes e confrontos em cascata; referências opcionais da partida usam `SetNull` conforme schema.

### Cuidados com o schema

- `pontuacaoEquipeA`, `pontuacaoEquipeB` e `PartidaResposta.pontos` são `Float`, pois a regra do jogo admite meio ponto.
- `Partida.confrontoId` é único: um confronto possui no máximo uma partida associada.
- `Equipe` possui unicidade de nome dentro do mesmo campeonato.
- `Confronto` possui unicidade de fase/ordem dentro do campeonato.
- Não transformar campos `Float` em inteiros: isso quebra a pontuação de 0,5.
- Não remover campos de estado (`faseTela`, `tentativaAtual`, `cicloEncerrado`, `tempoRestante`, `cronometroFimEm`, `respostaVisivel`, `resultadoPergunta`) sem revisar todo o fluxo do jogo, persistência e retomada.

### Histórico de migrations

1. `20260824111052_init_auth_rbac`: usuários, roles e permissões.
2. `20260830230740_init_e_novas_tabelas`: perguntas, alternativas e estrutura inicial de partidas.
3. `20260923120000_adicionar_controle_partida_auditoria`: campos de controle, perguntas/respostas associadas, status e auditoria.
4. `20261201150000_campeonatos_equipes_confrontos_pontuacao_decimal`: campeonatos, equipes, confrontos, vínculos com partidas, estados de tela/tentativa e pontuação decimal.

Migration já aplicada em uma instalação não deve ser editada retroativamente. Crie uma nova migration para mudanças futuras.

## 6. Regras funcionais que não podem ser perdidas

### 6.1 Campeonatos e chaveamento

- Um campeonato deve ter ao menos duas equipes.
- A criação valida nomes de equipe duplicados sem diferenciar maiúsculas/minúsculas.
- A geração automática do chaveamento suporta até 32 equipes.
- O gerador cria fases eliminatórias e trata quantidade de equipes que não fecha uma chave de potência de dois por meio de confrontos preliminares/folgas.
- O chaveamento não deve ser gerado novamente se já existem confrontos; a API retorna conflito e orienta editar os confrontos existentes.
- Um confronto pode receber vencedor; o vencedor avança para o `proximoConfrontoId` no slot `A` ou `B` configurado.
- Se o confronto final não possui próximo confronto, a conclusão do vencedor atualiza o campeonato para `finalizado`.
- Um empate pode ficar marcado como `empate`; a interface permite selecionar manualmente quem avança após o critério de desempate.
- Uma partida criada a partir de confronto deve manter coerência entre campeonato, confronto e equipes. Não criar duas partidas para o mesmo confronto.

### 6.2 Partidas

- A partida pode ser avulsa ou vinculada a campeonato/confronto.
- A criação exige nome, duas equipes diferentes, ao menos uma pergunta, tempo de resposta mínimo de 5 segundos, tipo de pergunta válido e pelo menos um assunto.
- A partida armazena configuração de tempo, quantidade de perguntas, embaralhamento, explicação e permissão para pular.
- Quando `embaralharPerguntas` está habilitado, a seleção deve ser aleatória; quando desabilitado, respeitar a seleção/ordem manual disponível na tela de criação.
- Partidas pausadas continuam sendo consideradas partidas em andamento nas listagens. `statusLista` normaliza `pausada` para `em_andamento`, enquanto `estadoCronometro` identifica o cronômetro como pausado.
- Não confundir status da partida com estado do cronômetro. Pausar cronômetro e pausar partida são operações relacionadas, mas não devem apagar o estado atual.

### 6.3 Ciclo do jogo e telas

Tipos definidos em `types/partida-jogo.ts`:

- `TelaJogo`: `aguardando_inicio`, `confronto`, `pergunta`.
- `StatusJogo`: `aguardando`, `em_andamento`, `pausada`, `finalizada`.
- `ResultadoPergunta`: `correta`, `incorreta` ou `null`.
- Equipe identificada internamente como `A` ou `B`.

Fluxo esperado no código atual:

1. A partida inicia na tela `aguardando_inicio`.
2. O início muda o status para `em_andamento` e avança de `aguardando_inicio` para `confronto`.
3. A tela de confronto apresenta os vídeos individuais dos mascotes das duas equipes.
4. A primeira mensagem visual `AGUARDANDO INÍCIO` é exibida somente na fase `aguardando_inicio`.
5. No confronto, o controlador define/recebe a equipe da vez.
6. `MOSTRAR_PERGUNTA` muda a tela para `pergunta` quando existe equipe da vez e o ciclo não foi encerrado.
7. A pergunta e o estado são sincronizados com o telão.
8. Ao avançar para a pergunta seguinte/anterior, o estado volta para `confronto`, zera tentativa e dados de resposta do ciclo, e pausa o status para o apresentador iniciar a próxima etapa.
9. A partida finalizada mostra `TelaFinal` e utiliza o vídeo de vitória configurado para cada lado da partida; em empate, exibe o placar sem vídeo geral.

Não remover as fases intermediárias nem voltar a exibir `AGUARDANDO INÍCIO` em todos os ciclos.

### 6.4 Regra de pontuação e réplica

A implementação de `avaliarResposta` em `contexts/GameContext.tsx` determina:

| Resultado | Consequência |
|---|---|
| Primeira tentativa correta | Equipe que respondeu recebe +1; ciclo termina |
| Primeira tentativa incorreta | Não pontua; a outra equipe assume; tentativa passa para 2; ciclo continua |
| Réplica correta | Equipe da réplica recebe +0,5; ciclo termina |
| Réplica incorreta | Não pontua; ciclo termina |

- A pontuação é decimal e não pode ser convertida para inteiro.
- `tentativa` só aceita 1 ou 2 no estado de jogo.
- `cicloEncerrado` impede uma nova avaliação para o mesmo ciclo.
- O gabarito aparece automaticamente após acerto em qualquer tentativa e após erro na réplica; a apresentação é neutra e não sugere acerto.
- Perguntas abertas são avaliadas pelo controlador como correta/incorreta, seguindo a mesma regra de pontuação e réplica.
- A tela pública não deve exibir rótulos desnecessários de tipo de pergunta, como “Pergunta aberta”, conforme requisito visual estabelecido.

### 6.5 Controle, telão e sincronização

- `contexts/GameContext.tsx` é a fonte central das regras e estado do jogo no cliente.
- `hooks/useGameSync.ts` gerencia a conexão Socket.IO, salas e troca de mensagens.
- O controlador usa `GameProvider` com `role="control"`.
- O telão usa `GameProvider` com `role="display"`.
- O telão recebe ações do controlador; não deve executar novamente suas próprias ações.
- Ao conectar, o cliente entra na sala `game-<partidaId>`.
- O telão solicita o estado atual (`STATE_REQUEST`) e o controlador responde (`STATE_RESPONSE`).
- As ações são enviadas por `sync-game-state` e recebidas em `game-state-updated`.
- O controlador persiste o estado em `/api/partidas/[id]/estado`.
- Preserve a sincronização do estado inicial, reconexão, sala específica por partida e limpeza dos listeners no unmount.

### 6.6 Botoeira física

O `server.js` possui uma ponte Socket.IO para dispositivos externos:

- `register-button-device`: registra dispositivo em uma partida após validação do `BUTTON_DEVICE_TOKEN`.
- `button-device-status`: informa se há dispositivo registrado/conectado para a partida.
- `button-press`: recebe `partidaId`, equipe (`A` ou `B`) e token.
- `button-press-accepted`: comunica o primeiro acionamento válido aceito.
- `button-press-rejected`: comunica token/registro inválido ou rodada já reivindicada.
- O servidor usa `buttonRoundLocked` para aceitar apenas o primeiro acionamento de cada rodada.
- O bloqueio é liberado em ações de próxima pergunta, pergunta anterior, reset e início.
- A ponte depende de `BUTTON_DEVICE_TOKEN` configurado no servidor e no dispositivo.

**Limite atual:** o bloqueio de botoeira é mantido em memória no processo Node. O `ecosystem.config.js` deve continuar com uma única instância (`fork`, `instances: 1`), pois o estado das salas Socket.IO e dos bloqueios não está compartilhado entre múltiplos processos. A implementação do servidor não comprova, por si só, que o hardware físico já está instalado ou operacional.

### 6.7 Mascotes e mídia

- `components/telao/Mascote.tsx` exibe vídeo, nome, pontuação e destaque da equipe ativa.
- A borda da equipe ativa é aplicada ao contêiner que envolve diretamente o vídeo.
- O indicador “Vez da equipe” deve ficar integrado à borda da imagem/moldura do mascote, não posicionado longe dela na div externa. Ajustes visuais devem respeitar a proporção original do vídeo e não criar faixas/fundos internos artificiais.
- Em tela de confronto, mostrar os vídeos individuais dos mascotes; não existe vídeo geral de confronto.
- Na tela final, `Partida.videoVitoriaEquipe1` e `Partida.videoVitoriaEquipe2` são fornecidos ao componente `TelaFinal`; não existe vídeo geral de empate.
- Os caminhos dos vídeos são strings públicas gravadas no banco, em `/media/campeonatos/...` para mascotes e `/media/partidas/...` para vídeos de vitória.
- Uploads são gravados no disco da aplicação em `public/media/campeonatos/...` (mascotes) e `public/media/partidas/...` (vitórias); não são armazenados como blob no PostgreSQL.
- O upload atual aceita `.mp4`, `.webm`, `.mov` e `.m4v`, com limite de 500 MB por arquivo.
- Não apagar vídeos antigos automaticamente ao substituir um caminho no banco sem uma política explícita de retenção/limpeza.

### 6.8 Perguntas e importação CSV

- Perguntas podem ser `objetiva` ou `aberta`.
- Perguntas objetivas exigem pelo menos duas alternativas (validação em `lib/validations/perguntas.ts`).
- A importação CSV exige cabeçalhos: `assunto`, `tipo`, `enunciado`, `alternativas`, `respostacorreta`, `explicacao`.
- O separador pode ser `;` ou `,`; alternativas são separadas por `|`.
- Para perguntas objetivas, a resposta correta pode ser a letra da alternativa (`A`, `B`, `C`...) ou o texto exato da alternativa.
- O arquivo-modelo está em `public/modelos/modelo-importacao-perguntas.csv`.
- O endpoint limita o arquivo CSV a 5 MB e registra auditoria da importação.
- Preserve o parser que trata campos entre aspas e delimitadores dentro de campos citados.

### 6.9 Auditoria

- A função central de gravação é `registrarAuditoria` em `lib/auditoria.ts`.
- O modelo `AuditLog` guarda usuário, ação, entidade, ID, descrição, detalhes e data.
- A decisão atual é **não registrar início e pausa da partida**, pois são eventos operacionais frequentes.
- A rota `app/api/partidas/[id]/estado/route.ts` registra a finalização quando o status muda para `finalizada`.
- Não reintroduzir logs de cada atualização do cronômetro, início ou pausa sem requisito explícito.
- Registros antigos de início/pausa, se existirem no banco, não são apagados por essa regra; apenas deixam de ser gerados pelo fluxo atualizado.

## 7. Autenticação e permissões

O catálogo está em `lib/permissions.ts`; a verificação comum é `hasPermission` e a proteção de páginas é feita por `exigirPermissao`/`exigirAlgumaPermissao` em `lib/autorizacao.ts`.

Permissões existentes:

- `dashboard.acessar`
- `perguntas.gerenciar`
- `usuarios.gerenciar`
- `jogo.configurar`
- `jogo.gerenciar`
- `auditoria.visualizar`
- `telao.abrir`

Perfis configurados pelo seed:

| Perfil | Permissões configuradas |
|---|---|
| Administrador | Todas as permissões cadastradas |
| Cadastrador | `dashboard.acessar`, `perguntas.gerenciar`, `telao.abrir` |
| Apresentador | `dashboard.acessar`, `jogo.configurar`, `jogo.gerenciar`, `telao.abrir` |
| Usuário | `telao.abrir` |

- O seed faz upsert de permissões, perfis e usuário administrador inicial.
- O seed usa variáveis `SEED_ADMIN_NOME`, `SEED_ADMIN_NIP`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_IDADE`, `SEED_ADMIN_PASSWORD`; se ausentes, há valores padrão definidos no código. Em ambientes reais, configure os valores seguros antes de executar o seed.
- Não execute seed automaticamente em toda atualização de produção: ele atualiza dados de roles/permissões e o administrador pelo NIP configurado.
- Verifique autorização no servidor/API, não apenas esconda botões no frontend. Ao criar ou alterar endpoint, avalie sessão e permissão apropriada.
- O código atual de algumas rotas de campeonato verifica autenticação, mas não necessariamente uma permissão específica; não assuma que a autorização granular já está aplicada em todos os endpoints. Revise e corrija com cuidado ao trabalhar nessas rotas.

## 8. Servidor, WebSocket e execução

### `server.js`

É o servidor customizado que cria um servidor HTTP, entrega requisições ao handler do Next.js e anexa Socket.IO ao mesmo servidor/porta.

- `npm run dev:ws` executa `node server.js` sem `--production`; em ambiente normal inicia Next.js em desenvolvimento.
- `npm run start:ws` executa `node server.js --production`.
- O argumento `--production` define `process.env.NODE_ENV = "production"` antes de importar/carregar Next.js; o `next({ dev })` recebe `dev: false`.
- Portanto `start:ws` usa a build de produção já existente em `.next`, junto com Socket.IO. Ele **não** executa `next build`.
- Next.js e Socket.IO compartilham a mesma porta (`PORT`, padrão `3000`).
- Não substituir `start:ws` por `next start`, pois `next start` isolado não anexa o Socket.IO deste `server.js`.

### Scripts identificados em `package.json`

| Script | Uso |
|---|---|
| `dev` | `node server.js` |
| `dev:ws` | Servidor customizado em desenvolvimento com Socket.IO |
| `dev:next` | Next.js dev sem o servidor Socket.IO customizado |
| `build` | `next build` |
| `start:ws` | Servidor customizado em produção com Socket.IO |
| `start` / `start:lan` | Também iniciam `server.js --production` |
| `db:migrate` | `prisma migrate deploy` |
| `db:seed` | `prisma db seed` |
| `db:studio` | Prisma Studio |
| `postinstall` | `prisma generate` |
| `deploy` | Executa `scripts/deploy.js` — inspecionar o script antes de usar |

### PM2

`ecosystem.config.js` inicia `npm run start:ws`, com `NODE_ENV=production`, `PORT=3000`, `instances: 1`, modo `fork`, reinício automático e limite de memória.

Comandos usuais:

```bash
pm2 start ecosystem.config.js
pm2 reload ecosystem.config.js
pm2 logs decatlo
pm2 status
```

Não aumentar o número de instâncias sem implementar adapter Socket.IO compartilhado e armazenamento distribuído do estado/bloqueio das botoeiras.

## 9. Variáveis de ambiente

Variáveis identificadas no `.env.example` e no código:

| Variável | Uso |
|---|---|
| `DATABASE_URL` | String de conexão PostgreSQL |
| `BUTTON_DEVICE_TOKEN` | Token compartilhado entre servidor e dispositivo físico |
| `PORT` | Porta HTTP; padrão 3000 no `server.js` |
| `NODE_ENV` | Ambiente; `start:ws` também define produção pelo argumento |
| `IP_ADDRESS` | Origem permitida em desenvolvimento pelo `next.config.ts` |
| `SEED_ADMIN_NOME` | Nome do administrador inicial |
| `SEED_ADMIN_NIP` | NIP do administrador inicial, exatamente 8 dígitos |
| `SEED_ADMIN_EMAIL` | Email do administrador inicial |
| `SEED_ADMIN_IDADE` | Idade do administrador inicial |
| `SEED_ADMIN_PASSWORD` | Senha inicial do administrador |

Nunca copiar valores secretos para `structure.md`. Manter `.env` fora do Git.

## 10. Fluxo seguro de atualização em Ubuntu

Para uma instalação já existente, com `.env` e PostgreSQL configurados:

1. Fazer backup do banco PostgreSQL.
2. Fazer backup da pasta `public/media` (e de qualquer outro diretório persistente configurado).
3. Atualizar os arquivos da aplicação sem sobrescrever `.env` e sem apagar mídia persistente.
4. Instalar dependências com `npm ci` (requer `package-lock.json` correspondente ao `package.json`). O `postinstall` executa `prisma generate`; pode-se executar explicitamente depois.
5. Executar `npx prisma generate` quando schema/cliente tiverem mudado ou para garantir geração consistente.
6. Executar `npm run db:migrate` para aplicar migrations pendentes em produção.
7. Executar `npm run build`.
8. Reiniciar o processo PM2 (`pm2 reload ecosystem.config.js`, se já estiver configurado; caso contrário iniciar).

Exemplo:

```bash
# Antes de substituir arquivos: faça backup do banco e de public/media.
npm ci
npx prisma generate
npm run db:migrate
npm run build
pm2 reload ecosystem.config.js
```

Se o processo ainda não estiver cadastrado no PM2:

```bash
pm2 start ecosystem.config.js
pm2 save
```

Observações:

- `prisma migrate deploy` aplica migrations já criadas; não cria migration nova.
- Não usar `prisma migrate dev` na máquina de produção.
- Não rodar `db:seed` em toda atualização. Seed é para instalação inicial ou atualização deliberada dos dados-base, depois de revisar os efeitos.
- `npm run start:ws` pode ser usado diretamente sem PM2, mas o processo ficará vinculado ao terminal/sessão.
- A pasta `public/media` precisa persistir, pois os vídeos não estão dentro do banco.
- O diretório `.next` é artefato de build e deve ser recriado para a versão nova.

## 11. Testes e checklist de regressão

Após mudanças em jogo, testar pelo menos:

- [ ] Partida avulsa e partida vinculada a campeonato.
- [ ] Criar campeonato com 2, 4, 8 e quantidade não potência de 2 de equipes.
- [ ] Chaveamento não é duplicado ao tentar gerar novamente.
- [ ] Vencedor avança para o slot correto do próximo confronto.
- [ ] Partida vinculada ao confronto mantém equipes e campeonato coerentes.
- [ ] Upload e reprodução de vídeo de mascote por equipe e vídeos de vitória por partida.
- [ ] Os arquivos em `public/media` continuam disponíveis após reiniciar o servidor.
- [ ] Telão e controle entram na sala da mesma partida e sincronizam estado inicial e ações.
- [ ] Pausar e retomar mantém pergunta, placar e tempo restante.
- [ ] Primeira resposta correta vale 1 ponto.
- [ ] Erro na primeira tentativa libera réplica para a outra equipe.
- [ ] Réplica correta vale 0,5 ponto; réplica incorreta encerra o ciclo sem ponto.
- [ ] Gabarito aparece automaticamente após acerto ou após erro na segunda tentativa; pode também ser controlado manualmente.
- [ ] Botoeira aceita apenas o primeiro acionamento válido da rodada e libera na próxima pergunta/reset/início.
- [ ] Permissões são verificadas no servidor e a interface não oferece acesso indevido.
- [ ] Auditoria registra somente o primeiro início e a primeira finalização; não registra pausas nem retomadas.
- [ ] Importação CSV lida com delimitador, aspas, alternativas e gabarito corretamente.
- [ ] Impressões continuam legíveis.

## 12. Pontos de atenção conhecidos para futuras IAs

Estes pontos são alertas de manutenção identificados ao inspecionar o repositório, não autorização para refatoração automática:

1. **Estado distribuído:** o estado principal é mantido no `GameContext` do controlador e sincronizado por Socket.IO; o backend persiste parte do estado via PATCH. Ao alterar o formato do estado, atualizar tipos, reducer, persistência, carregamento inicial e telão em conjunto.
2. **Persistência parcial do estado (verificar antes de alterar):** o `GameContext` envia `tela`, `tentativa` e `cicloEncerrado`, mas a implementação atual de `app/api/partidas/[id]/estado/route.ts` não grava esses três valores em `faseTela`, `tentativaAtual` e `cicloEncerrado`. O schema possui as colunas, porém o PATCH não as atualiza atualmente. Portanto, não presumir que esses detalhes sobrevivem a recarga/reconexão apenas porque existem no schema; qualquer correção deve atualizar contrato, validação, persistência e reconstrução do estado em conjunto.
3. **Histórico de respostas e réplica:** `PartidaResposta` tem unicidade por `partidaId + perguntaId`, e o PATCH atual faz upsert por essa chave. Além disso, esse upsert grava `pontos` como `1` para qualquer resultado correto e `0` para incorreto, sem refletir o valor de réplica de `0,5` calculado no `GameContext`. A pontuação principal da partida aceita `Float`, mas o histórico por pergunta precisa ser revisto antes de ser tratado como registro fiel das duas tentativas. Não modificar essa estrutura sem decidir como registrar a primeira tentativa e a réplica separadamente.
4. **Botoeira em memória:** `buttonRoundLocked` e `buttonDevices` vivem no processo Node; reinício do processo limpa esses mapas. Manter uma única instância PM2 enquanto não houver armazenamento/adapter compartilhado.
5. **Endpoint de finalização:** `/api/partidas/[id]/finalizar` e `/api/partidas/[id]/estado` utilizam o helper `lib/partidas/finalizar-partida.ts` para finalizar e avançar o vencedor no chaveamento.
6. **Permissões das APIs de campeonato:** confirmar autorização granular nas rotas antes de expor novas operações administrativas.
7. **Uploads:** os endpoints gravam arquivo local e atualizam o caminho no banco; em ambiente com mais de uma máquina/contêiner ou filesystem efêmero, os vídeos não serão compartilhados automaticamente. Para implantação atual no Ubuntu, preservar armazenamento local persistente.
8. **Chaveamento:** a lógica automática tem limite de 32 equipes e regras específicas para folgas/preliminares. Não substituir por um gerador genérico sem cobrir quantidades irregulares e avanço de vencedores.
9. **Mascote:** o arquivo atual `components/telao/Mascote.tsx` é sensível a ajustes de layout. O indicador “Vez da equipe” deve ser relativo à borda que envolve a imagem, integrado à moldura; não deve ficar posicionado na div externa distante do vídeo. Testar tamanhos grandes e pequenos, proporção do vídeo e telas diferentes.
10. **Next.js 16:** antes de alterar roteamento, APIs de servidor, parâmetros dinâmicos ou convenções, consultar a documentação local da versão instalada.
11. **Documentação e código:** se uma regra descrita aqui não corresponder mais ao código, investigar a mudança e atualizar este documento. Não “corrigir” o código apenas para fazê-lo coincidir com documentação possivelmente desatualizada.

## 13. Como registrar futuras alterações

Ao implementar uma funcionalidade relevante:

1. Atualize os arquivos de código e testes pertinentes.
2. Se houver alteração no banco, adicione migration nova e preserve as anteriores.
3. Atualize este documento nas seções afetadas (estrutura, API, modelo, regra funcional, implantação ou teste).
4. Acrescente uma entrada no `CHANGELOG.md` com data, resumo, arquivos/áreas afetadas e impacto de implantação.
5. Informe no resumo final quais arquivos foram alterados, se há migration, se é necessário `prisma generate`, se é necessário seed e quais comandos devem ser executados.
6. Diferencie claramente o que foi implementado, o que foi apenas preparado e o que ainda depende de hardware/serviço externo.

---

**Regra de ouro:** evoluir o Decatlo sem apagar o que já funciona. Antes de substituir uma parte, entenda como ela se conecta ao restante do sistema e preserve os comportamentos existentes que não fazem parte do escopo solicitado.


# Atualização funcional — 03 de dezembro de 2026

Esta seção complementa e, quando houver conflito, substitui as descrições anteriores sobre vídeos, campeonatos, criação de partidas, pontuação, chaveamento e auditoria.

## Vídeos

- O cadastro de uma equipe no campeonato guarda somente `Equipe.videoMascote`.
- Foram removidos do modelo `Equipe` o campo `videoVitoria` e do modelo `Campeonato` os campos `videoConfronto` e `videoEmpate`.
- Os vídeos de vitória pertencem à partida: `Partida.videoVitoriaEquipe1` e `Partida.videoVitoriaEquipe2`.
- A configuração dos dois vídeos ocorre na página de detalhes da própria partida, em “Vídeos de vitória desta partida”.
- Upload: `POST /api/partidas/[id]/midia`, com `tipo=vitoriaEquipe1` ou `tipo=vitoriaEquipe2` e o arquivo em `arquivo`.
- Os vídeos são armazenados em `public/media/partidas/<partidaId>/`. O banco guarda somente o caminho público.
- O telão usa o vídeo de vitória da partida correspondente ao lado vencedor. Se não houver vídeo, exibe um aviso. Empate não utiliza vídeo geral.

## Campeonatos e chaveamento

- As áreas de dados, equipes, chaveamento e partidas da página de campeonato são seções recolhidas por padrão. O conteúdo de cada seção é buscado sob demanda com `GET /api/campeonatos/[id]?secao=resumo|equipes|chaveamento|partidas`.
- O chaveamento automático embaralha aleatoriamente as equipes antes de distribuir os confrontos e as folgas.
- O avanço de vencedores ocorre no backend quando a partida vinculada é finalizada. O vencedor é inserido no slot configurado em `Confronto.proximoConfrontoId` e `Confronto.slotProximo`.
- Empates deixam o confronto em `empate`; o administrador pode escolher manualmente qual equipe avança.
- É possível criar confrontos de `fase=repescagem` com duas equipes que perderam confrontos finalizados e vincular o vencedor a um slot vazio de outro confronto. A repescagem não finaliza o campeonato por si só.
- O endpoint `POST /api/campeonatos/[id]/chaveamento` recebe `tipo=repescagem`, `equipe1Id`, `equipe2Id`, `proximoConfrontoId` e `slotProximo` (`A` ou `B`).

## Criação de partida e seleção de perguntas

- A criação é um fluxo sequencial de três etapas: informações gerais, banco de perguntas, revisão/criação.
- A quantidade de perguntas da partida é sempre definida separadamente da quantidade de candidatas selecionadas.
- Em modo manual, o usuário precisa selecionar exatamente a quantidade configurada. A ordem de seleção é preservada.
- Em modo embaralhado, o usuário seleciona um conjunto de candidatas; o servidor sorteia a quantidade configurada dentre esse conjunto.
- A lista de candidatas pode ser pesquisada por termo, filtrada por assunto e navegada por paginação. Há ações para selecionar todos os resultados filtrados, desmarcar todas as selecionadas ou desmarcar as perguntas da página.
- `POST /api/partidas` recebe `perguntaIds` com a lista de candidatas/selecionadas. O backend valida quantidade e pertencimento aos assuntos e tipo escolhidos.

## Respostas e telão

- Uma resposta correta revela imediatamente o gabarito, tanto na primeira tentativa quanto na réplica.
- Se a primeira equipe errar, a animação e a indicação de erro permanecem visíveis durante a transição; a réplica é liberada após aproximadamente 3,5 segundos.
- Se a segunda equipe errar, o gabarito também é revelado, com apresentação neutra (“Gabarito”), sem aparência de que houve acerto.
- O GIF usa uma chave única por pergunta/equipe/tentativa, cache-busting e temporização baseada no carregamento para evitar perder a animação.
- A tela final usa a altura disponível do viewport, não deve exigir rolagem e mantém vídeo, resultado e placar dentro da página.

## Finalização e auditoria

- A finalização da partida atualiza o status da partida e o confronto vinculado, calcula o vencedor pelo placar e avança a equipe vencedora ao próximo slot.
- Todos os caminhos de encerramento do controle devem chegar ao mesmo endpoint de estado: botão Finalizar, avanço após a última pergunta e pulo da última pergunta.
- `Partida.inicioRegistrado` impede múltiplos registros de início: a primeira transição efetiva para andamento gera `INICIO_PARTIDA`; retomar após pausa ou reiniciar a mesma partida não gera outro início.
- A primeira finalização gera `FINALIZACAO_PARTIDA`. Atualizações de cronômetro, pausas, retomadas e alterações de pergunta não geram registros de auditoria.

## Impressão do banco de perguntas

- `/dashboard/gerenciamento-perguntas/imprimir` apresenta os assuntos disponíveis antes de gerar o documento.
- A impressão exige selecionar um ou mais assuntos e contém somente as perguntas correspondentes, com alternativas, gabarito e explicação.

## Migração desta atualização

Nova migration: `20261203105000_videos_vitoria_e_inicio_unico`.

Ela:
1. Adiciona `Partida.inicioRegistrado` e marca como iniciadas as partidas que já estavam em andamento, pausadas ou finalizadas.
2. Adiciona `Partida.videoVitoriaEquipe1` e `Partida.videoVitoriaEquipe2`.
3. Copia os caminhos de `Equipe.videoVitoria` para cada partida existente que usa a equipe como equipe 1 ou equipe 2.
4. Remove `Equipe.videoVitoria`, `Campeonato.videoConfronto` e `Campeonato.videoEmpate`.

Após copiar os arquivos atualizados:
```bash
npm ci
npx prisma generate
npm run db:migrate
npm run build
npm run start:ws
```
Não executar seed para esta atualização. Preservar `.env` e `public/media` durante a implantação.
