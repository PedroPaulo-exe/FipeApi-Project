# Consulta FIPE

Projeto em Java com Spring Boot para consultar o preço de carros, motos e caminhões na Tabela FIPE.

Comecei como um programa de terminal para treinar consumo de API e conversão de JSON. Depois coloquei um site em TypeScript na frente, usando o próprio Spring como back-end.

## Como funciona

Você escolhe o tipo de veículo, a marca, o modelo e o ano, e o programa mostra o valor da tabela. No terminal ele lista os preços de todos os anos do modelo de uma vez.

Os dados vêm da API pública da FIPE (parallelum). O terminal usa a v1 e o site usa a v2.

## Tecnologias

Java 25, Spring Boot, Jackson, Maven, TypeScript e three.js.

## Pastas

- `src/main/java/.../principal`: menu do terminal
- `src/main/java/.../controller`: rotas que o site chama
- `src/main/java/.../service`: chamada HTTP e conversão do JSON
- `src/main/java/.../model`: records e classes com os dados da API
- `frontend`: o site

## Rodando

Precisa do Java 25 e de internet.

```bash
./mvnw spring-boot:run
```

No Windows é `mvnw.cmd spring-boot:run`.

O site abre em http://localhost:8080. Para usar o menu no terminal:

```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments=--fipe.console=true
```

Se tiver um token da API FIPE, coloque na variável de ambiente `FIPE_TOKEN`.

### Com Docker

```bash
docker build -t consulta-fipe .
docker run --rm -p 8080:8080 consulta-fipe
```

Para o terminal: `docker run -it --rm consulta-fipe --fipe.console=true`

Com token: `docker run --rm -p 8080:8080 -e FIPE_TOKEN=seu_token consulta-fipe`

A imagem compila o front-end sozinha, então não precisa rodar o `npm` antes.

## Rotas

`{tipo}` pode ser `cars`, `motorcycles` ou `trucks`.

- `GET /api/{tipo}/brands`
- `GET /api/{tipo}/brands/{marca}/models`
- `GET /api/{tipo}/brands/{marca}/models/{modelo}/years`
- `GET /api/{tipo}/brands/{marca}/models/{modelo}/years/{ano}`
