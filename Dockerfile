ARG BASE_IMAGE=europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/jre:openjdk-27-headless
FROM ${BASE_IMAGE}
ENV TZ="Europe/Oslo"
WORKDIR /app
COPY build/libs/app.jar app.jar
ENTRYPOINT ["java", "-Duser.language=nb", "-Duser.country=NO", "-jar", "app.jar"]
