FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY BE/pom.xml ./pom.xml
COPY BE/src ./src
COPY BE/tests/fixtures/constraint-policy.json ./tests/fixtures/constraint-policy.json
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp package

FROM eclipse-temurin:17-jre-jammy
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system troday && useradd --system --gid troday troday \
    && mkdir -p /app/uploads && chown -R troday:troday /app
WORKDIR /app
COPY --from=build /build/target/troday-api-0.0.1-SNAPSHOT.jar ./app.jar
USER troday
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
