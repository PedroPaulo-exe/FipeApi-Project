# ===== Etapa 1: compilar =====
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app

# Copia primeiro só o necessário para baixar as dependências (aproveita o cache)
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw dependency:go-offline -q

# Copia o código e gera o .jar (testes pulados: o teste atual trava esperando entrada)
COPY src src
RUN ./mvnw package -DskipTests -q

# ===== Etapa 2: executar =====
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/demo-0.0.1-SNAPSHOT.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]
