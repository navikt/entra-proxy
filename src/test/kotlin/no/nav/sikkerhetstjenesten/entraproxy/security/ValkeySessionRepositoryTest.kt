package no.nav.sikkerhetstjenesten.entraproxy.security

import io.kotest.assertions.throwables.shouldThrow
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.nulls.shouldBeNull
import io.kotest.matchers.shouldBe
import io.valkey.springframework.data.valkey.connection.ValkeyStandaloneConfiguration
import io.valkey.springframework.data.valkey.connection.valkeyglide.ValkeyGlideConnectionFactory
import io.valkey.springframework.data.valkey.core.ValkeyTemplate
import io.valkey.springframework.data.valkey.serializer.ValkeySerializer
import org.testcontainers.containers.GenericContainer
import java.time.Duration
import java.time.Instant
import java.util.UUID

class ValkeySessionRepositoryTest : FunSpec({
    val localPort = System.getenv("VALKEY_TEST_PORT")?.toInt()
    val container = if (localPort == null) {
        GenericContainer("valkey/valkey:8.1-alpine").withExposedPorts(6379)
    } else {
        null
    }
    var connectionFactory: ValkeyGlideConnectionFactory? = null
    lateinit var writer: ValkeySessionRepository
    lateinit var reader: ValkeySessionRepository

    beforeSpec {
        container?.start()
        val factory = ValkeyGlideConnectionFactory(
            ValkeyStandaloneConfiguration(container?.host ?: "127.0.0.1", localPort ?: container!!.firstMappedPort)
        ).apply { afterPropertiesSet() }
        connectionFactory = factory
        writer = ValkeySessionRepository(factory)
        reader = ValkeySessionRepository(factory)
    }

    afterSpec {
        connectionFactory?.destroy()
        container?.stop()
    }

    test("shares sessions and preserves changes from concurrent requests") {
        val session = writer.createSession().apply { setAttribute("original", "value") }
        writer.save(session)

        val first = requireNotNull(reader.findById(session.id))
        val second = requireNotNull(writer.findById(session.id))
        first.removeAttribute("original")
        first.setAttribute("first", "one")
        second.setAttribute("second", "two")
        reader.save(first)
        writer.save(second)

        requireNotNull(reader.findById(session.id)).attributeNames shouldBe setOf("first", "second")
        writer.deleteById(session.id)
    }

    test("rotates the ID and never recreates a deleted session on save") {
        val session = writer.createSession().apply { setAttribute("principal", "user") }
        writer.save(session)
        val previousId = session.id
        val staleSession = requireNotNull(reader.findById(previousId))

        val newId = session.changeSessionId()
        writer.save(session)
        reader.findById(previousId).shouldBeNull()
        requireNotNull(reader.findById(newId)).getAttribute<String>("principal") shouldBe "user"
        shouldThrow<IllegalStateException> { reader.save(staleSession) }

        reader.deleteById(newId)
        shouldThrow<IllegalStateException> { writer.save(session) }
        reader.findById(newId).shouldBeNull()
    }

    test("expires inactive sessions in Valkey") {
        val session = writer.createSession().apply {
            maxInactiveInterval = Duration.ofSeconds(1)
            lastAccessedTime = Instant.now().minusSeconds(2)
        }
        writer.save(session)
        reader.findById(session.id).shouldBeNull()
        shouldThrow<IllegalStateException> { writer.save(session) }
    }

    test("reads sessions written in the previous Spring Session Redis format") {
        val id = UUID.randomUUID().toString()
        val existingFormat = ValkeyTemplate<String, Any>().apply {
            setConnectionFactory(requireNotNull(connectionFactory))
            keySerializer = ValkeySerializer.string()
            hashKeySerializer = ValkeySerializer.string()
            afterPropertiesSet()
        }
        val now = Instant.now().toEpochMilli()
        existingFormat.opsForHash<String, Any>().putAll(
            "spring:session:sessions:$id",
            mapOf("creationTime" to now, "lastAccessedTime" to now, "maxInactiveInterval" to 1800, "sessionAttr:principal" to "user")
        )

        val session = requireNotNull(reader.findById(id))
        session.getAttribute<String>("principal") shouldBe "user"
        session.removeAttribute("principal")
        reader.save(session)
        existingFormat.opsForHash<String, Any>().hasKey("spring:session:sessions:$id", "sessionAttr:principal") shouldBe false
        reader.deleteById(id)
    }
})
