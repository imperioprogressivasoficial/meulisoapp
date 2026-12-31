// Teste no simulador: registra o diário de hoje tocando nas notas, como a cliente faria (frizz 2, brilho 4, maciez 4).
(async () => {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms))
  const grupos = [...document.querySelectorAll('.dia-diario__metrica')]
  ;[1, 3, 3].forEach((n, i) => grupos[i]?.querySelectorAll('button')[n]?.click())
  await espera(500)
  ;[...document.querySelectorAll('button')].find((b) => /o dia de hoje/.test(b.textContent))?.click()
})(); 0
