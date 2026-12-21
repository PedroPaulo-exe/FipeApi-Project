# Consulta FIPE — Consulta de Veículos

Aplicação desenvolvida em **Java** para consulta de informações de veículos utilizando a API pública da **Tabela FIPE**.

**Tema:** Consulta de veículos
**Linguagem:** Java
**API:** FIPE
**Formato dos dados:** JSON

## Sobre o projeto

O projeto permite consultar informações de veículos a partir dos dados disponibilizados pela API da Tabela FIPE.

O usuário escolhe o tipo de veículo que deseja consultar, seleciona uma marca e, posteriormente, pode consultar os modelos disponíveis para aquela marca.

Atualmente, são considerados três tipos de veículos:

* Carros
* Motos
* Caminhões

O projeto foi desenvolvido com foco no estudo de **consumo de APIs, conversão de dados JSON e organização de uma aplicação Java**.

## Funcionamento

O fluxo principal da aplicação é:

```text
Tipo de veículo
      ↓
Lista de marcas
      ↓
Escolha da marca
      ↓
Lista de modelos
      ↓
Escolha do modelo
      ↓
Informações do veículo
```

Os dados são obtidos diretamente da API da FIPE durante a execução da aplicação.

## Tecnologias utilizadas

* Java
* Spring Boot
* Jackson
* Maven
* API FIPE
* Records
* Streams

## Estrutura do projeto

```text
src/
└── main/
    └── java/
        └── com/projetofipe/demo/
            ├── model/
            │   ├── DadosMarca.java
            │   ├── DadosModelo.java
            │   └── ...
            │
            ├── service/
            │   ├── ConsumoApi.java
            │   └── ConverterDados.java
            │
            └── principal/
                └── Principal.java
```

### `principal`

Contém a lógica de interação com o usuário e o fluxo das consultas.

### `service`

Responsável pelo consumo da API e pela conversão dos dados recebidos.

### `model`

Contém as estruturas utilizadas para representar os dados retornados pela API.

## Exemplo de utilização

Ao executar a aplicação, o usuário escolhe o tipo de veículo:

```text
**** OPÇÕES ****

1 - Carro
2 - Moto
3 - Caminhão

Digite uma das opções para consultar:
```

Após escolher o tipo de veículo, a aplicação consulta a API e apresenta as marcas disponíveis.

```text
Você escolheu: carro

1 - Acura
2 - Agrale
3 - Alfa Romeo
4 - Aston Martin
...
```

O usuário então informa o código da marca para consultar os modelos disponíveis.

```text
Escolha um modelo: 59

Modelos disponíveis:

1 - Gol
2 - Golf
3 - Polo
...
```

## Como executar

### Pré-requisitos

* Java 25 ou superior
* Maven
* Acesso à internet

### Executando o projeto

Clone o repositório:

```bash
git clone <URL_DO_REPOSITORIO>
```

Entre na pasta do projeto:

```bash
cd <nome-do-projeto>
```

Execute a aplicação:

```bash
./mvnw spring-boot:run
```

No Windows:

```bash
mvnw.cmd spring-boot:run
```

Também é possível executar a aplicação diretamente através de uma IDE, como o IntelliJ IDEA.

### Executando com Docker

Não é necessário ter Java ou Maven instalados, apenas o [Docker](https://docs.docker.com/get-docker/).

Construa a imagem:

```bash
docker build -t consulta-fipe .
```

Execute a aplicação:

```bash
docker run -it --rm consulta-fipe
```

O parâmetro `-it` é obrigatório: a aplicação é interativa e precisa ler o que é digitado no terminal.

## API utilizada

O projeto utiliza a API pública da FIPE para obter os dados dos veículos.

Endpoint base utilizado pela aplicação:

```text
https://parallelum.com.br/fipe/api/v1/
```

As consultas são realizadas de acordo com o tipo de veículo e os códigos selecionados pelo usuário.

## Objetivos do projeto

O projeto tem como objetivo praticar:

* Consumo de APIs REST
* Requisições HTTP
* Manipulação de JSON
* Conversão de JSON para objetos Java
* Utilização de `record`
* Utilização de Streams
* Organização de responsabilidades em diferentes classes
* Interação com o usuário através do terminal

