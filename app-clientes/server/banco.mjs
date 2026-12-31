/**
 * Banco do Meu Liso: SQLite (módulo nativo node:sqlite, sem dependências).
 * Um arquivo só (DATA_DIR/meuliso.db) + as fotos em DATA_DIR/fotos. Copia diária em DATA_DIR/copias.
 */
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT,
  aniversario TEXT,
  cidade TEXT,
  consentimento_marketing INTEGER NOT NULL DEFAULT 0,
  consentimento_lgpd_em TEXT NOT NULL,
  onboarding TEXT,
  criado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS provedores (
  provedor TEXT NOT NULL,
  sub TEXT NOT NULL,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criado_em TEXT NOT NULL,
  PRIMARY KEY (provedor, sub)
);
CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criada_em TEXT NOT NULL,
  expira_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessoes_usuario ON sessoes(usuario_id);
CREATE TABLE IF NOT EXISTS cronogramas (
  usuario_id TEXT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  perfil TEXT,
  feitos TEXT NOT NULL DEFAULT '[]',
  inicio TEXT,
  atualizado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS diario (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dia TEXT NOT NULL,
  frizz INTEGER NOT NULL,
  brilho INTEGER NOT NULL,
  maciez INTEGER NOT NULL,
  atualizado_em TEXT NOT NULL,
  PRIMARY KEY (usuario_id, dia)
);
CREATE TABLE IF NOT EXISTS fotos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('evolucao','diagnostico')),
  arquivo TEXT NOT NULL,
  mime TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS fotos_usuario ON fotos(usuario_id);
CREATE TABLE IF NOT EXISTS diagnosticos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  respostas TEXT,
  resultado TEXT NOT NULL,
  foto_id TEXT REFERENCES fotos(id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS diagnosticos_usuario ON diagnosticos(usuario_id);
CREATE TABLE IF NOT EXISTS notificacoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  lida INTEGER NOT NULL DEFAULT 0,
  rota TEXT,
  chave TEXT,
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS notificacoes_usuario ON notificacoes(usuario_id);
CREATE TABLE IF NOT EXISTS redefinicoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criada_em TEXT NOT NULL,
  expira_em TEXT NOT NULL,
  usada_em TEXT
);
CREATE INDEX IF NOT EXISTS redefinicoes_usuario ON redefinicoes(usuario_id);
-- números de uso do app: só contagens por dia, sem nome, e-mail ou conteúdo
CREATE TABLE IF NOT EXISTS uso (
  dia TEXT NOT NULL,
  evento TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, evento)
);
-- opiniões das clientes durante o teste (a equipe vê sem nome nem e-mail)
CREATE TABLE IF NOT EXISTS opinioes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nota INTEGER NOT NULL,
  texto TEXT,
  tela TEXT,
  criado_em TEXT NOT NULL
);
-- erros que aconteceram no app (no celular da cliente), para a equipe corrigir
CREATE TABLE IF NOT EXISTS erros_app (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mensagem TEXT NOT NULL,
  detalhe TEXT,
  tela TEXT,
  navegador TEXT,
  criado_em TEXT NOT NULL
);
-- questionário curto do teste fechado (1ª e 3ª semana): a equipe vê sem nome nem e-mail
CREATE TABLE IF NOT EXISTS pesquisas (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  semana INTEGER NOT NULL CHECK (semana IN (1, 3)),
  ajudou TEXT,
  confundiu TEXT,
  pagaria TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  PRIMARY KEY (usuario_id, semana)
);
-- perguntas à assistente e as respostas (a equipe revê sem nome nem e-mail; apagadas depois de 90 dias)
CREATE TABLE IF NOT EXISTS assistente (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  pergunta TEXT NOT NULL,
  resposta TEXT NOT NULL,
  encaminhar TEXT NOT NULL,
  origem TEXT NOT NULL,
  util INTEGER,
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS assistente_usuario_criado ON assistente (usuario_id, criado_em);
-- as 30 perguntas de teste que a Tássia aprova antes de liberar a assistente para as clientes
CREATE TABLE IF NOT EXISTS assistente_teste (
  n INTEGER PRIMARY KEY,
  pergunta TEXT NOT NULL,
  resposta TEXT,
  encaminhar TEXT,
  origem TEXT,
  aprovada INTEGER,
  rodado_em TEXT
);
-- quem usou o app em cada dia, por um código (hash da conta), apagado depois de 90 dias
CREATE TABLE IF NOT EXISTS uso_ativos (
  dia TEXT NOT NULL,
  chave TEXT NOT NULL,
  PRIMARY KEY (dia, chave)
);
-- aparelhos em que a cliente aceitou receber avisos (Web Push)
CREATE TABLE IF NOT EXISTS push_inscricoes (
  endpoint TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS push_usuario ON push_inscricoes(usuario_id);
-- agenda das próximas sessões do cronograma, enviada pelo app, para avisar com o app fechado
CREATE TABLE IF NOT EXISTS lembretes (
  usuario_id TEXT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  ativo INTEGER NOT NULL DEFAULT 1,
  hora INTEGER NOT NULL DEFAULT 9,
  agenda TEXT NOT NULL DEFAULT '[]',
  enviado_dia TEXT,
  atualizado_em TEXT NOT NULL
);
-- preferências dos avisos (quais tipos e em que hora) e o que já saiu em cada dia
-- consentimentos dados dentro do app (ex.: enviar a pergunta à IA), com data; revogar apaga a linha
CREATE TABLE IF NOT EXISTS consentimentos (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  aceito_em TEXT NOT NULL,
  PRIMARY KEY (usuario_id, tipo)
);
-- respostas da assistente que a cliente denunciou (exigência das lojas para IA generativa)
CREATE TABLE IF NOT EXISTS denuncias_ia (
  assistente_id TEXT NOT NULL REFERENCES assistente(id) ON DELETE CASCADE,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  motivo TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  PRIMARY KEY (assistente_id, usuario_id)
);
-- pedidos de exclusão feitos pela página pública (link por e-mail, uso único)
CREATE TABLE IF NOT EXISTS exclusoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criada_em TEXT NOT NULL,
  expira_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS avisos_prefs (
  usuario_id TEXT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  preferencias TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS avisos_enviados (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  dia TEXT NOT NULL,
  PRIMARY KEY (usuario_id, tipo, dia)
);
`

export function abrirBanco(dataDir) {
  fs.mkdirSync(path.join(dataDir, 'fotos'), { recursive: true })
  const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;')
  db.exec(ESQUEMA)
  // colunas novas em bancos que já existiam: de onde a conta veio (link da Império) e a unidade
  const colunas = db.prepare('PRAGMA table_info(usuarios)').all().map((c) => c.name)
  if (!colunas.includes('origem')) db.exec('ALTER TABLE usuarios ADD COLUMN origem TEXT')
  if (!colunas.includes('unidade')) db.exec('ALTER TABLE usuarios ADD COLUMN unidade TEXT')
  // conta aberta pelo app da Google Play ou da App Store ('android' | 'ios'): lá o app é grátis, sem bloqueio nem aviso de venda
  if (!colunas.includes('loja')) db.exec('ALTER TABLE usuarios ADD COLUMN loja TEXT')
  return db
}

/** Copia consistente do banco (VACUUM INTO), mantendo as 7 mais recentes. */
export function copiaDoBanco(db, dataDir) {
  const pasta = path.join(dataDir, 'copias')
  fs.mkdirSync(pasta, { recursive: true })
  const dia = new Date().toISOString().slice(0, 10)
  const destino = path.join(pasta, `meuliso-${dia}.db`)
  if (!fs.existsSync(destino)) db.exec(`VACUUM INTO '${destino.replace(/'/g, "''")}'`)
  const antigas = fs.readdirSync(pasta).filter((f) => /^meuliso-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().slice(0, -7)
  for (const f of antigas) fs.rmSync(path.join(pasta, f), { force: true })
}
