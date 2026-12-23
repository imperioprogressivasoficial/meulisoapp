# Meu Liso na Google Play

App Android que abre o Meu Liso (https://meuliso.n8nimperio.tech) em tela cheia, sem a barra do navegador
(Trusted Web Activity, gerado com o Bubblewrap do Google). Qualquer mudança no site aparece no app na hora,
sem publicar versão nova na loja.

- **Nome do pacote:** `br.com.imperioprogressivas.meuliso` (não muda depois de publicado)
- **Versão:** 1.0.0 (versionCode 1) · minSdk 24 · targetSdk 36
- **Permissões:** só notificações (para os lembretes do cronograma). Sem ID de publicidade.

## Como gerar o .aab

1. A chave de envio (upload key) fica **fora do repositório**. Ao lado desta pasta, crie `keystore.properties`:
   ```
   storeFile=chave-upload.keystore
   storePassword=...
   keyAlias=meuliso
   keyPassword=...
   ```
   e coloque o arquivo `chave-upload.keystore` na mesma pasta. Os dois estão no `.gitignore`.
2. Com o Android SDK instalado (`ANDROID_HOME`), rode `./gradlew bundleRelease`.
3. O arquivo sai em `app/build/outputs/bundle/release/app-release.aab`.
4. A cada versão nova, aumente `versionCode` (e `appVersionCode` em `twa-manifest.json`).

## Testar no celular antes da loja

`./gradlew assembleRelease` gera `app/build/outputs/apk/release/app-release.apk`, assinado com a mesma chave de envio.
Instale no Android (permitir "fontes desconhecidas"). Como a impressão da chave de envio já está na VPS, ele abre em
tela cheia, com notificações nativas.

## Depois do primeiro envio: tela cheia (sem barra do navegador)

No Play Console: **Configuração → Integridade do app → Assinatura de apps**, copie a impressão **SHA-256** da
chave de assinatura do app. Na VPS (Docker Manager, projeto meuliso), coloque na variável `ANDROID_SHA256`
(se houver mais de uma, separe por vírgula) e reinicie. O site passa a responder
`/.well-known/assetlinks.json` e o app abre sem a barra de endereço.

---

## Ficha da loja (pt-BR)

**Nome do app (até 30):** Meu Liso: cronograma capilar

**Descrição curta (até 80):** Cronograma capilar, diário e evolução do cabelo, para todo tipo de fio.

**Descrição completa:**

> O Meu Liso organiza o cuidado do seu cabelo, do jeito que ele é: liso, ondulado, cacheado ou crespo.
>
> Responda algumas perguntas sobre o seu cabelo e receba um cronograma capilar de 4 semanas, com hidratação,
> nutrição e reconstrução nos dias certos para a sua rotina de lavagem. O plano leva em conta química recente,
> uso de calor e o que mais incomoda você.
>
> **O que você encontra no Meu Liso**
> • Cronograma capilar montado para o seu tipo de cabelo, com passo a passo de cada etapa
> • Lembretes no celular no dia de cada cuidado
> • Diário do cabelo: frizz, brilho e maciez em um minuto por dia, com gráfico da sua evolução
> • Fotos de evolução guardadas numa pasta privada, que só você vê
> • Dicas de cuidado indicadas para o seu tipo de cabelo
> • Assistente para dúvidas rápidas sobre o seu cronograma
>
> **Seus dados são seus**
> Suas fotos e registros ficam numa área privada da sua conta. Você exporta seus dados ou apaga a conta
> direto pelo app, quando quiser.
>
> O Meu Liso é by Império Progressivas, especialista em alisamento na Bahia. As orientações do app são
> cuidados gerais e não substituem a avaliação de um profissional ou de um dermatologista.

**Categoria:** Beleza · **Tags sugeridas:** cuidados com o cabelo, beleza
**E-mail de contato:** contato@imperioprogressivas.com.br
**Site:** https://meuliso.n8nimperio.tech/#/conheca
**Política de privacidade:** https://meuliso.n8nimperio.tech/#/privacidade

**Imagens** (geradas a partir do app atual, com a conta de demonstração):
- Ícone 512×512: `store_icon.png` (nesta pasta)
- Imagem de destaque 1024×500: `loja/destaque-1024x500.png`
- 7 capturas de tela de celular 1080×1920: `loja/captura-1.png` a `loja/captura-7.png`

---

## Conteúdo do app (respostas para o Console)

| Seção | Resposta |
|---|---|
| Anúncios | Não, o app não tem anúncios |
| ID de publicidade | Não usa (o manifesto não tem `AD_ID`) |
| Público-alvo | 18 anos ou mais; não é voltado a crianças |
| Classificação do conteúdo | Questionário IARC, categoria "Referência, notícias ou educação" (ou "Todas as outras"); sem violência, sexo, drogas, jogos de azar nem conversa entre usuários |
| Apps governamentais | Não |
| Recursos financeiros | Não oferece |
| Saúde | Não é app de saúde/medicina; é de beleza (cuidado com o cabelo) |
| Status do comerciante | Não vende nada pelo app por enquanto |
| Detalhes do login | Login com e-mail e senha. Conta de teste para o revisor: **demo@meuliso.app** / **meuliso2026** (conta de demonstração com dados fictícios; volta ao início todo dia e não pode ser excluída nem ter a senha trocada) |

### Segurança dos dados

- Os dados são **criptografados em trânsito** (HTTPS): **Sim**
- A pessoa pode **pedir a exclusão** dos dados: **Sim**, direto no app (Perfil → Configurações → Excluir conta)
- Dados **compartilhados com terceiros**: **Não** (hospedagem, e-mail e a assistente são prestadores de serviço
  que processam em nome do app, o que pelo Google não conta como compartilhamento)

| Tipo de dado (Google) | Coletado | Obrigatório? | Para quê |
|---|---|---|---|
| Informações pessoais → Nome | Sim | Sim | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais → Endereço de e-mail | Sim | Sim | Gerenciamento da conta |
| Informações pessoais → Número de telefone | Sim | Não (opcional) | Gerenciamento da conta |
| Informações pessoais → Outras informações (data de aniversário) | Sim | Não (opcional) | Personalização |
| Fotos e vídeos → Fotos | Sim | Não (opcional) | Funcionalidade do app (Evolução e diagnóstico) |
| Atividade no app → Outro conteúdo gerado pelo usuário (diário, perfil do cabelo, perguntas à assistente) | Sim | Sim | Funcionalidade do app, personalização |
| Atividade no app → Interações com o app (contagens de uso sem identificar a pessoa) | Sim | Sim | Análise |
| Informações e desempenho do app → Registros de falhas (relato de erro sem nome nem e-mail) | Sim | Sim | Análise |
| IDs do dispositivo ou outros IDs (endereço de notificações do aparelho) | Sim | Não (opcional) | Funcionalidade do app (lembretes) |

Não coletado: localização, contatos, dados financeiros, mensagens, áudio, arquivos, calendário, navegação na web.

### Antes de enviar para revisão

- [ ] Política de Privacidade e Termos **sem a faixa de rascunho**: preencher razão social, CNPJ e e-mail do
      encarregado de dados e fazer a revisão jurídica (o Google lê a política).
- [x] Conta de teste criada (demo@meuliso.app); falta colar em "Detalhes do login".
- [x] `.aab` 1.0.0 (versionCode 1) gerado e assinado com a chave de envio; impressão SHA-256 da chave de envio já
      configurada na VPS (`ANDROID_SHA256`), então o `.apk` de teste abre em tela cheia.
- [ ] Depois do primeiro envio, somar a impressão da **chave de assinatura do app** (Play Console) em `ANDROID_SHA256`,
      separada por vírgula.
- [ ] Países: só Brasil.
