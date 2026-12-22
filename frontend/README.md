# Front-end

Site da consulta, em TypeScript puro. O `tsc` compila `src/` para `dist/` e o three.js vem da CDN.

O Spring já serve esta pasta junto com o back-end, então normalmente não precisa rodar nada aqui. Para mexer no código:

```bash
npm install
npm run watch
npm start
```

O `npm start` abre em http://localhost:3000 e chama a API em http://localhost:8080, então o back-end precisa estar rodando.

Colocando `?demo` na URL o site usa dados de exemplo em vez da API.
