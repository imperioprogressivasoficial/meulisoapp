/** Teste do arquivo que liga o app Android ao site (Digital Asset Links). Rodar: node server/teste-android.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-android-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const IMP = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0')).join(':')
async function com(env, fn) {
  const s = criarServidor({ dataDir: path.join(tmp, 'dados'), dist, env })
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  try { await fn(`http://127.0.0.1:${s.address().port}/.well-known/assetlinks.json`) } finally { s.close() }
}
try {
  await com({}, async (url) => assert.equal((await fetch(url)).status, 404))
  await com({ ANDROID_SHA256: 'nao-e-impressao' }, async (url) => assert.equal((await fetch(url)).status, 404))
  await com({ ANDROID_SHA256: ` ${IMP} , ${IMP.replace(/^00/, 'ff')}` }, async (url) => {
    const r = await fetch(url)
    assert.equal(r.status, 200)
    assert.equal(r.headers.get('content-type'), 'application/json')
    const [d] = await r.json()
    assert.deepEqual(d.relation, ['delegate_permission/common.handle_all_urls'])
    assert.deepEqual(d.target, { namespace: 'android_app', package_name: 'br.com.imperioprogressivas.meuliso', sha256_cert_fingerprints: [IMP.toUpperCase(), IMP.replace(/^00/, 'FF').toUpperCase()] })
  })
  await com({ ANDROID_SHA256: IMP, ANDROID_PACKAGE: 'com.exemplo.app' }, async (url) => assert.equal((await (await fetch(url)).json())[0].target.package_name, 'com.exemplo.app'))
  console.log('Android: assetlinks.json só aparece com a impressão configurada, no formato do Google. ok')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
