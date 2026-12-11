# Meu Liso

**Meu Liso, by Império Progressivas**: web app instalável (PWA) de cuidados com o cabelo para **todos os tipos de fio**
(liso, ondulado, cacheado e crespo). É um app B2C: não tem agenda, pagamentos, pontos, loja nem unidades.
A única referência à Império Progressivas é a assinatura "by Império Progressivas" (componente `MarcaMeuLiso`) e os textos legais.

## Como testar
```bash
npm install
npm run dev          # modo demonstração (dados só no aparelho)
```
- **Demonstração:** sem `VITE_API_URL`, o app abre no onboarding. Para ver o app já preenchido: `#/demo` (cliente de exemplo **Linda**).
- **Modo conectado (conta de verdade):** `npm run server` sobe a API em `localhost:3000`; em outro terminal `VITE_API_URL=/api npm run dev`
  (o Vite encaminha `/api` para o servidor). Ou `VITE_API_URL=/api npm run build && npm run server` e abra `localhost:3000`.
- **Cadastro novo:** "Começar" → perguntas do perfil de cabelo → "Seu plano" → "Criar minha conta" (nome, e-mail, senha) → app.
- **Servidor:** `npm run test:server` sobe o servidor real numa pasta temporária e confere cadastro, login, cookies, CSRF, limites,
  cronograma e diário em dois aparelhos, fotos, diagnósticos, troca de senha, exportação e exclusão de conta.
- **Regras de mesclagem:** `node scripts/testar-mesclar.ts` (`src/data/mesclar.ts`).

## Navegação
| Aba | Rota | O que tem |
|---|---|---|
| Início | `/inicio` | Etapa do cronograma de hoje, check-in do diário, dica pelo incômodo principal, lembrete neutro de cuidado pós-química |
| Cronograma | `/cuidados`, `/cuidados/H·N·R` | Plano de 4 semanas (hidratação, nutrição, reconstrução), marcar como feito, passo a passo e **tipos** de produto (sem marca, sem loja) |
| Diário | `/diario` | Frizz, brilho e maciez de 1 a 5 por dia, gráfico de 14 dias e uma dica a partir dos registros |
| Evolução | `/evolucao` | Fotos do cabelo ao longo do tempo, com comparador da primeira com a mais recente |
| Perfil | `/perfil` | Nome, aniversário, atalhos, sair |

Outras telas: `/diagnostico` (também sem login), `/perfil-cabelo`, `/dicas`, `/notificacoes`, `/configuracoes` (avisos, LGPD: baixar e excluir dados),
e as públicas `/ajuda`, `/privacidade`, `/termos` e `/conheca` (página do app com o botão "Começar"). Qualquer outra rota mostra "Página não encontrada".

### Perfil de cabelo (onboarding)
Nome · objetivos (hidratar, definir cachos, reduzir frizz, crescimento, recuperar danos, manter o liso, entender o cabelo) · tipo de cabelo ·
química no cabelo (nenhuma, progressiva/alisamento, coloração, luzes/mechas, descoloração, relaxamento) · quando foi a última química
(só para quem tem) · comprimento · estado do fio · incômodos (em ordem) · lavagens por semana · calor · lembretes.
As respostas montam o "Seu plano", o cronograma de um toque e a dica do Início. Para manter compatibilidade com o banco,
o campo `ultimaProgressiva` do jsonb guarda hoje "quando foi a última química".

### Onde ficam os dados
| Dado | Demonstração | Conectado (servidor próprio) |
|---|---|---|
| Conta, perfil e respostas do cabelo | `localStorage` (`imperio:banco`) | SQLite: `usuarios` (senha com scrypt, nunca em texto) |
| Fotos da Evolução e do diagnóstico | `localStorage` | Arquivos em `DATA_DIR/fotos/<usuário>/` + tabela `fotos` |
| Diagnósticos | `localStorage` | Tabela `diagnosticos`. Até o servidor confirmar, ficam em `imperio-diagnosticos-pendentes-*` |
| Cronograma | `localStorage` (`imperio-cronograma-*`) | Tabela `cronogramas`, com cópia no aparelho |
| Diário | `localStorage` (`imperio-diario-*`) | Tabela `diario` (um registro por dia), com cópia no aparelho |
| Avisos | `localStorage` | Tabela `notificacoes` |

**Sincronização (modo conectado).** Cronograma e diário continuam guardados no aparelho para a tela responder na hora;
cada alteração também é gravada no servidor logo em seguida (`src/data/cronograma.ts`, `src/data/diario.ts`).
Ao entrar e a cada sincronização (`sincronizar` em `src/data/store.ts` → `src/data/sincronia.ts`) o app carrega do servidor e mescla
(regras puras em `src/data/mesclar.ts`):
- **cronograma:** o servidor vence. O aparelho só vence quando tem uma alteração que ainda não subiu e é mais nova que o `atualizado_em` do servidor;
- **diário:** dia a dia, vale o registro gravado por último; dias que só existem no aparelho sobem;
- **diagnósticos:** os que ainda não subiram aparecem junto com os do servidor e são reenviados (o id é o mesmo, então não duplica).

Se o servidor falhar, aparece um aviso e a cópia do aparelho continua valendo. Trocou de celular: ao entrar, tudo volta.

## Servidor (pasta `server/`)
Node 22, sem dependências: usa o SQLite embutido (`node:sqlite`). Serve a API em `/api/*` e o site compilado (`dist/`) na mesma origem.
- **Login:** e-mail e senha. Sessão por cookie `ml_sessao` (HttpOnly, SameSite=Lax, Secure atrás de HTTPS, 60 dias; só o hash do token fica no banco).
- **Proteções:** limite de tentativas de login/cadastro, bloqueio de requisições de outra origem (CSRF), corpo só JSON, fotos validadas pelo conteúdo
  (JPEG, PNG ou WebP, até 8 MB), cabeçalhos de segurança, cada pessoa só enxerga os próprios dados.
- **Variáveis:** `PORT` (3000), `DATA_DIR` (pasta `dados/`: banco, fotos, cópias), `DIST` (pasta do site compilado).
- **Cópias:** uma cópia diária do banco em `DATA_DIR/copias` (guarda as últimas 7). Faça backup da pasta `DATA_DIR` fora da VPS também.
- **Rotas:** `/api/saude`, `/api/cadastro`, `/api/entrar`, `/api/sair`, `/api/eu`, `/api/perfil`, `/api/onboarding`, `/api/senha`, `/api/exportar`,
  `DELETE /api/conta`, `/api/notificacoes/*`, `/api/cronograma`, `/api/diario`, `/api/fotos`, `/api/diagnosticos`.

> A pasta `supabase/` (migrations e testes) é de uma versão anterior e **não é mais usada pelo app**. Foi mantida só como histórico.

## Fotografia
12 fotos editoriais geradas com Higgsfield (Soul 2.0), com modelos fictícias de diferentes tons de pele e tipos de cabelo. Cada foto tem uma função (boas-vindas, diagnóstico, cronograma, dicas, painel lateral). As cópias otimizadas (WebP, 640 e 1200 px) ficam em `public/img/`. O workflow `.github/workflows/baixar-fotos.yml` baixa as fotos de novo sempre que `src/data/fotos.ts` muda.

## O que ainda depende de ação externa
| Peça | O que falta |
|---|---|
| Esqueci a senha | Precisa de um remetente de e-mail (SMTP da Hostinger ou outro) para mandar o link de redefinição |
| Login com Google / código por WhatsApp | Chaves do Google e provedor de WhatsApp; hoje só e-mail e senha |
| Backup fora da VPS | Copiar a pasta de dados (`/data` no container) para outro lugar com frequência |
| E-mail de suporte | Preencher `EMAIL_SUPORTE` em `src/data/config.ts` (a Ajuda só mostra o contato depois disso) |
| Textos legais | Razão social, CNPJ, e-mail do encarregado (LGPD) e revisão jurídica nos campos `[preencher]` de `src/screens/publico/Legal.tsx` |
| Lembretes / push com app fechado | Chaves VAPID e função de envio |

## Onde ajustar
- **Perguntas, plano inicial e dicas do Início:** `src/data/perfilCabelo.ts`.
- **Cronograma (etapas, passos e tipos de produto):** `src/data/cronograma.ts`. **Diário:** `src/data/diario.ts`. **Dicas:** `src/data/dicas.ts`. **Ajuda:** `src/data/ajuda.ts`.
- **Demonstração:** `src/data/seed.ts` (mude `VERSAO_BANCO` quando o formato mudar).
- **Visual:** design system em `src/ds/` e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).
