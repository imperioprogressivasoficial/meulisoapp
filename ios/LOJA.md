# Meu Liso no iPhone

App nativo (Swift) que abre o Meu Liso no modo "app da loja" (`?app=ios`): grátis, sem venda, sem bloqueio.
ID `br.com.imperioprogressivas.meuliso`, só iPhone, iOS 16.4+, sem compra dentro do app.

O que o app faz além da página:
- Lembretes do próprio iPhone (cronograma, diário, foto, leitura, dicas), agendados no aparelho: chegam sem internet.
- Tela sem internet com os próximos cuidados e o diário de hoje; o dia guardado vai para a conta quando a internet volta.
- Câmera e fotos só com a permissão do iPhone; compartilhar imagem do resultado e a cópia dos dados.
- Links de fora (Instagram, WhatsApp, lojas) abrem fora do app.

Teste: `.github/workflows/iphone.yml` compila e testa no simulador com conta descartável, num servidor de
demonstração montado no próprio teste. As telas ficam no ramo `telas-iphone`.

Envio à Apple: `.github/workflows/iphone-enviar.yml`, só à mão e só com o OK do Bruno.
Antes, o dono do repositório cria os segredos APPLE_KEY_ID, APPLE_ISSUER_ID, APPLE_KEY_P8 e APPLE_TEAM_ID
(nunca no código) e o app no App Store Connect com este ID.
