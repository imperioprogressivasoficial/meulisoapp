# Sons do Meu Liso

Sons originais, sintetizados em Python (numpy). Ficam em `public/sons/*.mp3` (128 kbps) e tocam por `src/lib/sons.ts`.

**Padrão:** acordes calmos em Dó maior com nona (Dó5 a Mi6), entrada lenta sem estalo, sala macia,
nada acima de ~5 kHz. Por cima, texturas de salão bem suaves:

| Som | Textura | Onde toca |
|---|---|---|
| toque | creme | troca de aba |
| alternar | escova | chaves liga/desliga |
| folha | prancha | abrir painel (folha de baixo) |
| sucesso | vapor da prancha | etapa marcada |
| conquista | escova longa + arpejo | conquista / confete forte |
| aviso | creme | novo ciclo do cronograma |
| erro | só tom | mensagem de erro |
| notificacao | borrifador | aviso que chega com o app aberto |
| lembrete | dois borrifos | aviso do dia de cuidado com o app aberto |
| mensagem | creme | resposta da assistente |
| enviar | prancha curtinha | pergunta enviada à assistente |
| pagina | roçar de escova | cartões do "Entenda o seu fio" |
| alinhar | prancha longa + acorde | fios alinhados no primeiro acesso |
| presente | escova + arpejo | cartão do mês grátis |

**Gerar de novo** (numpy e ffmpeg), dentro de `docs/`:

```
mkdir -p v4 && python3 sons-gerar.py && python3 sons-gerar-novos.py   # cria v4/*.wav
for f in v4/*.wav; do ffmpeg -y -i "$f" -c:a libmp3lame -b:a 128k "../public/sons/$(basename "${f%.wav}").mp3"; done
```

O som do aviso fora do app (celular bloqueado) é o do próprio aparelho: o Android e o iPhone não deixam um app web trocar esse som.
