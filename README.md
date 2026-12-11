# Meu Liso

App de cuidado com o cabelo para todos os tipos de fio (liso, ondulado, cacheado e crespo), by Império Progressivas.

- **Cronograma capilar** de 4 semanas, montado a partir de um quiz.
- **Diário do cabelo**, **Evolução** em fotos e **Diagnóstico**.
- Instalável no celular (PWA). Conta com e-mail e senha e dados guardados no servidor próprio (VPS); sem servidor, roda em modo demonstração.

O app fica em [`app-clientes/`](app-clientes/). Veja o [README do app](app-clientes/README.md) para rodar, testar e entender o servidor.

## Publicação (VPS)

`app-clientes/deploy/vps/docker-compose.yml` compila o site e roda o servidor (API + site) direto deste repositório, com um volume para o banco e as fotos, em https://meuliso.n8nimperio.tech (Docker + Traefik, HTTPS automático).

## Segurança

Este repositório é público e não contém senhas nem chaves. Senhas e chaves nunca ficam no código. Os dados das clientes (banco e fotos) ficam num volume da VPS, fora do repositório.
