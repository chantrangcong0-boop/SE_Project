FROM eclipse-temurin:25-jre-noble

WORKDIR /app
COPY backend/target/backend-*.jar app.jar
COPY frontend/dist/ web/

ENV SPRING_WEB_RESOURCES_STATIC_LOCATIONS=file:/app/web/
EXPOSE 8080
USER 10001:10001
ENTRYPOINT ["java", "-jar", "app.jar"]
