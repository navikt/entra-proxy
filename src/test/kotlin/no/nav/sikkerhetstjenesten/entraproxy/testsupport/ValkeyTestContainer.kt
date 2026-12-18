package no.nav.sikkerhetstjenesten.entraproxy.testsupport

import org.testcontainers.containers.GenericContainer

internal fun valkeyTestContainer() =
    GenericContainer("valkey/valkey:9.2.2-alpine")
        .withExposedPorts(6379)
        .withCommand("valkey-server", "--notify-keyspace-events", "Egx")
