FROM eclipse-temurin:25-jdk AS build
WORKDIR /app

COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw dependency:go-offline -q

COPY src src
COPY frontend frontend
RUN ./mvnw package -DskipTests -q && cp target/*.jar app.jar

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/app.jar app.jar
RUN useradd -r app
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
