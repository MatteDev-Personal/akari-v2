FROM eclipse-temurin:17-jre-alpine
WORKDIR /opt/Lavalink

RUN apk add --no-cache curl libgcc && \
    curl -fsSL -o Lavalink.jar \
      https://github.com/lavalink-devs/Lavalink/releases/latest/download/Lavalink.jar && \
    mkdir -p plugins

EXPOSE 2333
ENTRYPOINT ["java", "-jar", "Lavalink.jar"]
