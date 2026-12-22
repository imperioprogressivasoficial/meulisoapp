/**
 * Envio de e-mail por SMTP, sem dependências (node:net + node:tls).
 *
 * Configuração por variáveis de ambiente (nunca no código nem no repositório):
 *   SMTP_HOST      ex.: smtp.hostinger.com
 *   SMTP_PORT      465 (TLS direto, padrão) ou 587 (STARTTLS)
 *   SMTP_USUARIO   a conta que envia, ex.: nao-responda@seudominio.com.br
 *   SMTP_SENHA     a senha dessa conta
 *   SMTP_DE        remetente exibido (padrão: "Meu Liso <SMTP_USUARIO>")
 *   SMTP_INSEGURO  "1" só nos testes locais: permite servidor sem criptografia
 *
 * Sem SMTP_HOST o envio fica desligado e a recuperação de senha avisa que ainda não está disponível.
 */
import net from 'node:net'
import tls from 'node:tls'
import crypto from 'node:crypto'

export function configEmail(env = process.env) {
  if (!env.SMTP_HOST || !env.SMTP_USUARIO || !env.SMTP_SENHA) return null
  const porta = Number(env.SMTP_PORT || 465)
  return {
    host: env.SMTP_HOST, porta, usuario: env.SMTP_USUARIO, senha: env.SMTP_SENHA,
    de: env.SMTP_DE || `Meu Liso <${env.SMTP_USUARIO}>`,
    tlsDireto: porta === 465, inseguro: env.SMTP_INSEGURO === '1',
  }
}

/** Uma conversa SMTP: lê respostas (com várias linhas) e manda comandos. */
function conversa(socket) {
  let buffer = ''
  let espera = null
  const fila = []
  const tentar = () => {
    // resposta completa = linha "250 ..." (código + espaço), depois de linhas "250-..."
    const m = /(^|\r\n)(\d{3}) [^\r\n]*\r\n/.exec(buffer)
    if (!m || !espera) return
    const fim = m.index + m[0].length
    const texto = buffer.slice(0, fim)
    buffer = buffer.slice(fim)
    const e = espera; espera = null
    e.ok({ codigo: Number(m[2]), texto })
    if (fila.length) { espera = fila.shift(); tentar() }
  }
  const aoDado = (d) => { buffer += d.toString('utf8'); tentar() }
  const aoErro = (err) => { if (espera) { const e = espera; espera = null; e.falha(err) } }
  const ligar = (s) => { s.on('data', aoDado); s.on('error', aoErro) }
  const soltar = (s) => { s.removeListener('data', aoDado); s.removeListener('error', aoErro) }
  ligar(socket)
  return {
    ler: () => new Promise((ok, falha) => { const p = { ok, falha }; if (espera) fila.push(p); else { espera = p; tentar() } }),
    /** antes do STARTTLS: o socket cru deixa de ser lido aqui (quem lê passa a ser o TLS) */
    soltar() { soltar(socket) },
    trocar(s) { socket = s; buffer = ''; ligar(s) },
    get socket() { return socket },
  }
}

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64')
/** Assunto com acentos (RFC 2047). */
const cabecalho = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`)
const enderecoDe = (de) => (/<([^>]+)>/.exec(de)?.[1] ?? de).trim()
const quebrar76 = (s) => s.replace(/.{76}/g, '$&\r\n')

export function montarMensagem({ de, para, assunto, texto, html }) {
  const fronteira = `ml_${crypto.randomBytes(12).toString('hex')}`
  const nome = /^(.*)<[^>]+>$/.exec(de)?.[1]?.trim()
  const linhas = [
    `From: ${nome ? `${cabecalho(nome)} <${enderecoDe(de)}>` : de}`,
    `To: <${para}>`,
    `Subject: ${cabecalho(assunto)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${enderecoDe(de).split('@')[1] ?? 'meuliso'}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${fronteira}"`,
    '',
    `--${fronteira}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    quebrar76(b64(texto)),
    `--${fronteira}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    quebrar76(b64(html)),
    `--${fronteira}--`,
    '',
  ]
  return linhas.join('\r\n')
}

/** Envia um e-mail. Lança erro se o servidor SMTP recusar. */
export async function enviarEmail(cfg, { para, assunto, texto, html }, { tempoMs = 20_000 } = {}) {
  if (!cfg) throw new Error('E-mail não configurado')
  if (/[\r\n<>]/.test(para)) throw new Error('Destinatário inválido')
  const abrir = () => new Promise((ok, falha) => {
    const s = cfg.tlsDireto
      ? tls.connect({ host: cfg.host, port: cfg.porta, servername: cfg.host }, () => ok(s))
      : net.connect({ host: cfg.host, port: cfg.porta }, () => ok(s))
    s.once('error', falha)
  })
  const socket = await abrir()
  socket.setTimeout(tempoMs, () => socket.destroy(new Error('Tempo esgotado no SMTP')))
  const c = conversa(socket)
  const espera = async (esperado) => {
    const r = await c.ler()
    if (!esperado.includes(r.codigo)) throw new Error(`SMTP respondeu ${r.codigo}`)
    return r
  }
  const manda = (linha, esperado) => { c.socket.write(linha + '\r\n'); return espera(esperado) }
  try {
    await espera([220])
    let ehlo = await manda('EHLO meuliso', [250])
    let seguro = cfg.tlsDireto
    if (!seguro && /STARTTLS/i.test(ehlo.texto)) {
      await manda('STARTTLS', [220])
      c.soltar()
      const s = await new Promise((ok, falha) => { const t = tls.connect({ socket: c.socket, servername: cfg.host }, () => ok(t)); t.once('error', falha) })
      c.trocar(s); seguro = true
      ehlo = await manda('EHLO meuliso', [250])
    }
    if (!seguro && !cfg.inseguro) throw new Error('O servidor SMTP não oferece conexão segura')
    await manda('AUTH LOGIN', [334])
    await manda(b64(cfg.usuario), [334])
    await manda(b64(cfg.senha), [235])
    await manda(`MAIL FROM:<${enderecoDe(cfg.de)}>`, [250])
    await manda(`RCPT TO:<${para}>`, [250, 251])
    await manda('DATA', [354])
    const corpo = montarMensagem({ de: cfg.de, para, assunto, texto, html }).replace(/\r\n\./g, '\r\n..')
    await manda(`${corpo}\r\n.`, [250])
    await manda('QUIT', [221]).catch(() => undefined)
  } finally {
    c.socket.destroy()
  }
}

const escapar = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])

/** E-mail de redefinição de senha, nas cores do Meu Liso. */
export function emailRedefinicao({ nome, link }) {
  const primeiro = String(nome || '').split(' ')[0] || 'Oi'
  const assunto = 'Crie uma nova senha no Meu Liso'
  const texto = [
    `${primeiro}, recebemos um pedido para criar uma nova senha na sua conta do Meu Liso.`,
    '',
    'Abra este link para escolher a nova senha. Ele vale por 1 hora e só pode ser usado uma vez:',
    link,
    '',
    'Se não foi você, pode ignorar este e-mail: a sua senha continua a mesma.',
    '',
    'Meu Liso, by Império Progressivas',
  ].join('\n')
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F3EEE5;font-family:Helvetica,Arial,sans-serif;color:#3A3128">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EEE5;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFDF8;border-radius:20px;padding:32px">
<tr><td style="font-size:20px;font-weight:600;padding-bottom:4px">Meu Liso</td></tr>
<tr><td style="font-size:11px;letter-spacing:3px;color:#756653;padding-bottom:24px">BY IMPÉRIO PROGRESSIVAS</td></tr>
<tr><td style="font-size:16px;line-height:24px;padding-bottom:16px">${escapar(primeiro)}, recebemos um pedido para criar uma nova senha na sua conta.</td></tr>
<tr><td style="padding:8px 0 24px"><a href="${escapar(link)}" style="display:inline-block;background:#C6A56A;color:#2E261E;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">Criar nova senha</a></td></tr>
<tr><td style="font-size:14px;line-height:21px;color:#756653;padding-bottom:16px">O link vale por 1 hora e só pode ser usado uma vez. Se não foi você, pode ignorar este e-mail: a sua senha continua a mesma.</td></tr>
<tr><td style="font-size:12px;line-height:18px;color:#756653;word-break:break-all">Se o botão não abrir, copie este endereço no navegador:<br>${escapar(link)}</td></tr>
</table></td></tr></table></body></html>`
  return { assunto, texto, html }
}

/** Confirmação do pedido de exclusão feito pela página pública (sem entrar no app). */
export function emailExclusao({ nome, link }) {
  const primeiro = String(nome || '').split(' ')[0] || 'Oi'
  const assunto = 'Confirme a exclusão da sua conta do Meu Liso'
  const texto = [
    `${primeiro}, recebemos um pedido para excluir a sua conta do Meu Liso.`,
    '',
    'Abra este link para confirmar. Ele vale por 1 hora:',
    link,
    '',
    'Ao confirmar, apagamos o seu perfil, as respostas sobre o cabelo, o diário, o cronograma, as fotos e as conversas com a assistente. Isso não pode ser desfeito.',
    'Se não foi você, ignore este e-mail: nada será apagado.',
    '',
    'Meu Liso, by Império Progressivas',
  ].join('\n')
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F3EEE5;font-family:Helvetica,Arial,sans-serif;color:#3A3128">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EEE5;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFDF8;border-radius:20px;padding:32px">
<tr><td style="font-size:20px;font-weight:600;padding-bottom:4px">Meu Liso</td></tr>
<tr><td style="font-size:11px;letter-spacing:3px;color:#756653;padding-bottom:24px">BY IMPÉRIO PROGRESSIVAS</td></tr>
<tr><td style="font-size:16px;line-height:24px;padding-bottom:16px">${escapar(primeiro)}, recebemos um pedido para excluir a sua conta do Meu Liso.</td></tr>
<tr><td style="font-size:14px;line-height:21px;color:#756653;padding-bottom:16px">Ao confirmar, apagamos o perfil, as respostas sobre o cabelo, o diário, o cronograma, as fotos e as conversas com a assistente. Isso não pode ser desfeito.</td></tr>
<tr><td style="padding:8px 0 24px"><a href="${escapar(link)}" style="display:inline-block;background:#3A3128;color:#FFFDF8;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">Confirmar exclusão</a></td></tr>
<tr><td style="font-size:14px;line-height:21px;color:#756653;padding-bottom:16px">O link vale por 1 hora. Se não foi você, ignore este e-mail: nada será apagado.</td></tr>
<tr><td style="font-size:12px;line-height:18px;color:#756653;word-break:break-all">Se o botão não abrir, copie este endereço no navegador:<br>${escapar(link)}</td></tr>
</table></td></tr></table></body></html>`
  return { assunto, texto, html }
}
