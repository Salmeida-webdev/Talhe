# Talhe

Plataforma demonstrativa de inteligência comercial e previsão de demanda.

## Arquitetura

A interface estática responsiva é compilada com Vite e publicada no Netlify. A API roda em Cloudflare Workers e os dados ficam no Cloudflare D1. As consultas e alterações são delimitadas por empresa. O perfil regional é limitado à filial autorizada. O cache de leitura expira em 30 segundos e não há carga automática de dados sintéticos.

Os perfis são demonstrativos. O login e a credencial temporária de demonstração são preenchidos ao selecionar um perfil. A credencial expira em cinco minutos e não concede acesso a dados reais. Não utilize dados reais ou credenciais de produção nesta demonstração.

## Desenvolvimento

Requer Node.js 24 e npm.

```sh
npm ci
npm test
npm run build
npm run dev
```

O frontend usa a API publicada. Para uma instalação independente, configure `VITE_API_URL` e o binding `DB` do Worker. O segredo `SESSION_SECRET` deve ser criado no Cloudflare e nunca incluído no repositório. A configuração do ambiente está em `wrangler.toml`.

## Banco

`sql/schema.sql` contém o esquema D1. A base demonstrativa existente foi migrada separadamente. Não execute cargas volumosas automaticamente. Mantenha backups antes de alterar um banco existente.

## Publicação

O Netlify executa `npm run build` e publica `dist`. A função Edge gera um nonce por resposta HTML e aplica CSP com `strict-dynamic`. Somente o módulo de entrada da aplicação recebe o nonce.

Desenvolvido por LMX Soluções Digitais/Segundo Almeida.
