FROM node:22-alpine AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/tsconfig.json ./
COPY frontend/src src
RUN npm run build

FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw dependency:go-offline -q
COPY src src
COPY frontend/index.html frontend/
COPY frontend/css frontend/css
COPY frontend/models frontend/models
COPY --from=front /front/dist frontend/dist
RUN ./mvnw package -DskipTests -q && cp target/*.jar app.jar

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd -r app
COPY --from=build /app/app.jar app.jar
USER app
EXPOSE 8080
ENV FIPE_TOKEN=""
ENTRYPOINT ["java", "-jar", "app.jar"]
