// Teste no simulador: exclui a conta descartável pelo caminho da cliente (Configurações → Excluir conta → EXCLUIR).
(async () => {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms))
  const botao = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(t))
  botao('Excluir conta')?.click()
  await espera(1500)
  const campo = [...document.querySelectorAll('input')].find((i) => i.closest('label')?.textContent.includes('EXCLUIR'))
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, 'EXCLUIR')
  campo.dispatchEvent(new Event('input', { bubbles: true }))
  await espera(800)
  botao('Excluir definitivamente')?.click()
})(); 0
