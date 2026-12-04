# Turtle's Company

Sistema web privado para a organização familiar **Turtle's Company**: membros, calendário, eventos,
campeonatos, olimpíadas, rankings, premiações, votação recreativa, documentos, galeria, projetos,
auditoria e exportação. (O módulo financeiro foi removido desta versão por decisão da família.)

A interface é responsiva, tem tema claro/escuro persistente e não exibe dados fictícios. Todos os
indicadores e rankings são calculados a partir dos registros do PostgreSQL.

## O que está implementado

- **Auth e permissões:** e-mail/senha, confirmação de cadastro, recuperação de senha, papéis
  `admin`, `family` e `activity_manager`, primeiro usuário administrador e RLS no banco.
- **Membros:** cadastro central, foto, interesses, vínculo opcional com login, prevenção de
  duplicidade por nome + nascimento, arquivamento lógico e restauração.
- **Painel e calendário:** indicadores reais, aniversariantes, próximos eventos, projetos, votações
  abertas, visões mensal/semanal/diária/lista, busca, filtros e itens automáticos de partidas,
  modalidades olímpicas, projetos e tarefas.
- **Campeonatos:** pontos configuráveis, equipes/capitães/integrantes, partidas, mata-mata,
  pênaltis, fases, estatísticas livres por membro, classificação calculada por view e desempates
  configuráveis por campeonato.
- **Olimpíadas:** edições, modalidades, participantes, medalhas e quadro calculado por ouros,
  pratas e bronzes.
- **Rankings e troféus:** estatísticas acumuladas, quadro geral de medalhas, títulos, linha do tempo
  e sala de troféus por pessoa.
- **Premiações:** categorias editáveis/desativáveis, edições anuais, indicados membros ou convidados,
  vencedor, justificativa, nome de cerimônia configurável e Hall da Fama.
- **Votação:** urna recreativa com teclado numérico, branco, nulo, corrigir e confirmar; recibo e
  cédula em tabelas separadas; função transacional `security definer`; bloqueio de voto duplo;
  resultados somente após encerramento; cédulas sem leitura direta pela API.
- **Documentos/galeria:** buckets privados, upload, categorias, busca, álbuns por ano/categoria e
  vínculo com atividades.
- **Projetos:** participantes, tarefas, responsáveis, prazos, status e progresso calculado.
  cauteloso.
- **Administração:** usuários/papéis, responsáveis por atividade, categorias, configurações, log de
  auditoria e exportação JSON/CSV.

## Pré-requisitos

- Node.js 20+;
- uma conta no [Supabase](https://supabase.com);
- para publicar: uma conta em Vercel, Netlify ou Cloudflare Pages.

## 1. Projeto Supabase já criado

O sistema já está apontado para o projeto real:

- **Project URL:** https://jblniwriyvowrknquhcw.supabase.co
- **Painel:** https://supabase.com/dashboard/project/jblniwriyvowrknquhcw
- **Chave pública (publishable):** `sb_publishable_w6BBCLvDN5kP4B4iqhpw7w_8joRXhUt`
- **Chave anon (legacy, usada pelo app):** ver `.env.local`

As migrations já foram aplicadas nesse projeto. As seções abaixo servem para recriar o ambiente em
outra conta ou projeto.

## 1.1. Criar um novo projeto Supabase (opcional)

### Pelo painel (mais simples)

1. Crie um projeto novo no painel do Supabase. Guarde a senha do banco em local seguro.
2. Abra **SQL Editor** e execute, nesta ordem:
   - `supabase/migrations/20261203000100_initial_schema.sql`
   - `supabase/migrations/20261203000200_private_exports.sql`
   - `supabase/migrations/20261203000300_election_integrity.sql`
   - `supabase/migrations/20261203000400_configurable_champions.sql`
3. Em **Project Settings → API**, copie a **Project URL** e a chave pública **anon/publishable**.
4. Em **Authentication → Sign In / Providers**, mantenha **Email** habilitado.
5. Em **Authentication → URL Configuration**, configure:
   - **Site URL:** a URL pública do site;
   - **Redirect URLs:** `https://SEU-DOMINIO/entrar` e
     `https://SEU-DOMINIO/redefinir-senha` (em desenvolvimento, use também
     `http://localhost:5173/entrar` e `http://localhost:5173/redefinir-senha`).

### Pela CLI

```bash
npx supabase login
npx supabase projects create turtles-company \
  --org-id SUA_ORGANIZACAO --db-password 'UMA_SENHA_FORTE' --region sa-east-1
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

Os buckets privados `avatars`, `documents` e `gallery` e suas políticas são criados pela migration.

## 2. Primeiros passos no sistema

1. Abra o site e clique em **Criar conta**. A primeira conta criada vira **Administrador**
   automaticamente (trigger `handle_new_user`).
2. Em **Membros**, cadastre as pessoas da família (foto, apelido, nascimento, interesses).
3. Em **Usuários e acessos**, veja quem entrou e ajuste papéis (`Administrador`, `Familiar`,
   `Responsável por atividade`). Para responsáveis, atribua o evento/campeonato/olimpíada.
4. Opcional: em **Configurações**, ajuste o nome da família e da cerimônia anual.

O banco foi entregue **vazio**: nenhum membro, evento, campeonato, medalha, projeto ou votação
fictícios. Todos os indicadores mostram estado vazio até existir registro real.

## 3. Configurar e executar

```bash
cp .env.example .env.local
# edite .env.local com a URL e a chave pública do projeto
npm install
npm run dev
```

Variáveis:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-ou-publishable
```

**Nunca** coloque `service_role` em variáveis `VITE_*`, no código do navegador ou no repositório.
Este app não precisa dela.

Abra `http://localhost:5173` e crie a primeira conta. O trigger `handle_new_user` a tornará
administradora automaticamente. Depois, cadastre os membros e vincule as contas de login quando
quiser permitir participação/votação.

## 4. E-mail de recuperação e confirmação

**Situação atual do projeto:** a confirmação de e-mail está **desligada** (`mailer_autoconfirm`)
para a família conseguir entrar sem depender de SMTP; a rota “Esqueci minha senha” está implementada
e a chamada de recuperação é aceita, mas o envio usa o servidor de e-mail padrão do Supabase
(limitado, sem domínio próprio e com risco de spam). Para uso real:

O Supabase pode enviar e-mails de teste com limites. Para uso real pela família:

1. Configure um provedor SMTP em **Authentication → Emails / SMTP Settings**.
2. Confirme o domínio/remetente no provedor de e-mail.
3. Revise os templates de confirmação e recuperação.
4. Configure corretamente Site URL e Redirect URLs.
5. Teste cadastro, confirmação e “Esqueci minha senha” em uma janela anônima.

Sem SMTP/domínio confirmado, a recuperação pode cair em spam ou sofrer limite de envio. O app não
simula envio de e-mail.

## 5. Publicar na Vercel (recomendado)

O build é um site estático em `dist/`, com `npm run build`.

### Vercel

1. Suba esta pasta para um repositório (GitHub/GitLab) ou rode `npx vercel` dentro dela.
2. Framework: **Vite**. Build: `npm run build`. Output: `dist`.
3. Em **Settings → Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL=https://jblniwriyvowrknquhcw.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<chave anon do .env.local>`
4. Publique. A URL `https://SEU-PROJETO.vercel.app` já funciona em qualquer celular, tablet ou
   computador, com HTTPS e o mesmo banco central.
5. No Supabase, em **Authentication → URL Configuration**, troque **Site URL** pela URL da Vercel e
   inclua `https://SEU-PROJETO.vercel.app/**` em **Redirect URLs**. O curinga `https://*.vercel.app/**`
   já está liberado para testes.
6. Em **Project Settings → Domains**, adicione um domínio próprio se quiser.

O `vercel.json` já contém o rewrite necessário para as rotas da SPA.

### Netlify

1. Importe o repositório. O `netlify.toml` já define build, publish e redirect.
2. Cadastre as variáveis `VITE_*`.
3. Publique e configure o domínio.

### Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- Variáveis: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
- O arquivo `public/_redirects` já é copiado para o build e mantém as rotas da SPA.

Depois de publicar, atualize as URLs de autenticação no Supabase. Todos os aparelhos acessam o
mesmo banco central; não há “sincronização” simulada.

## Segurança e privacidade

- RLS está habilitada em todas as tabelas e há políticas reais por papel e por atividade atribuída.
- A classificação, os quadros de medalhas, o progresso e os rankings são calculados, não digitados.
- `election_voter_receipts` guarda somente **quem participou**; `election_ballots` guarda somente
  **o conteúdo anônimo**. Não há chave estrangeira entre as duas.
- O voto só entra pela função `cast_vote`, em uma transação, com validação de período, status,
  elegibilidade, candidato e duplicidade.
- A API não concede `SELECT` em cédulas. A função de resultados exige `status = 'closed'`.
- A exportação de cédulas só ocorre após o encerramento e omite ID, data/hora e qualquer ligação
  com o recibo, reduzindo correlação por horário. Ainda assim, a urna é recreativa e **não oferece
  anonimato criptográfico garantido**.
- Storage é privado, com URLs assinadas temporárias.
- Logs de auditoria registram operações importantes. Não há tela para editar/apagar logs.

## Backup

A tela **Administração → Backup e exportação** gera JSON e CSV. O JSON inclui metadados/caminhos dos
arquivos, mas não os binários dos buckets. Para produção, habilite backups do Supabase e mantenha
 cópias dos buckets `avatars`, `documents` e `gallery`.

## Observações

- O módulo financeiro **não faz parte desta versão** (decisão da família). O schema não cria tabelas
  financeiras, para não incentivar uso antes da conversa em família.
- Campeonatos de pontos corridos usam as partidas finalizadas não marcadas como mata-mata. Em
  mata-mata, o vencedor considera o placar e, se necessário, os pênaltis.
- Para títulos em campeonatos com final, a final encerrada define o campeão; sem final, usa-se a
  liderança calculada. A ordem configurável de desempate é aplicada na tela de classificação.
- Convidados avulsos são permitidos somente onde solicitado (premiações e candidatos), sem poluir o
  cadastro central de membros.

## Estrutura

```text
src/                  Interface React + TypeScript
src/pages/            Módulos do sistema
src/components/       Layout, formulários, tabelas e componentes visuais
supabase/migrations/  Schema, views, RLS, funções, triggers e storage
public/_redirects     Fallback de SPA para hospedagem estática
```
