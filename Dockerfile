FROM eclipse-temurin:25-jdk AS build
WORKDIR /build
COPY . .
RUN chmod +x mvnw \
    && mkdir -p calculadora/db \
    && ./mvnw --batch-mode --no-transfer-progress flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf \
    && ./mvnw --batch-mode --no-transfer-progress clean package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN groupadd --system rtc && useradd --system --gid rtc --home-dir /app rtc
COPY --from=build --chown=rtc:rtc /build/target/api-regime-geral.jar /app/api-regime-geral.jar
COPY --from=build --chown=rtc:rtc /build/calculadora/db /app/calculadora/db
USER rtc
ENV SPRING_PROFILES_ACTIVE=offline
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60.0 -XX:+ExitOnOutOfMemoryError"
EXPOSE 10000
CMD ["sh", "-c", "exec java -jar /app/api-regime-geral.jar --server.address=0.0.0.0 --server.port=${PORT:-10000}"]
