package no.nav.sikkerhetstjenesten.entraproxy.security

import io.kotest.assertions.throwables.shouldThrow
import io.kotest.core.spec.style.BehaviorSpec
import io.kotest.matchers.nulls.shouldBeNull
import io.kotest.matchers.shouldBe
import io.valkey.springframework.data.valkey.connection.ValkeyStandaloneConfiguration
import io.valkey.springframework.data.valkey.connection.valkeyglide.ValkeyGlideConnectionFactory
import io.valkey.springframework.data.valkey.core.ValkeyTemplate
import io.valkey.springframework.data.valkey.serializer.ValkeySerializer
import no.nav.sikkerhetstjenesten.entraproxy.testsupport.valkeyTestContainer
import java.time.Duration.ofSeconds
import java.time.Instant.now
import java.util.UUID

class ValkeySessionRepositoryTest : BehaviorSpec({
    val container = valkeyTestContainer()
    var connectionFactory: ValkeyGlideConnectionFactory? = null
    lateinit var writer: ValkeySessionRepository
    lateinit var reader: ValkeySessionRepository

    beforeSpec {
        container.start()
        val factory = ValkeyGlideConnectionFactory(
            ValkeyStandaloneConfiguration(container.host, container.firstMappedPort)
        )
        connectionFactory = factory
        factory.afterPropertiesSet()
        writer = ValkeySessionRepository(factory)
        reader = ValkeySessionRepository(factory)
    }

    afterSpec {
        val destroyResult = runCatching { connectionFactory?.destroy() }
        val stopResult = runCatching { container.stop() }
        destroyResult.onFailure { failure ->
            stopResult.exceptionOrNull()?.let(failure::addSuppressed)
        }.getOrThrow()
        stopResult.getOrThrow()
    }

    Given("en sesjon som deles mellom to sesjonslagre") {
        When("samtidige forespørsler endrer ulike attributter") {
            Then("begge endringene bevares") {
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
        }
    }

    Given("en lagret sesjon og en utdatert kopi") {
        When("sesjons-ID-en byttes og sesjonen deretter slettes") {
            Then("attributtene bevares ved bytte av ID, og lagring av utdaterte kopier gjenoppretter ikke sesjonen") {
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
        }
    }

    Given("en sesjon som har vært inaktiv lenger enn tidsgrensen") {
        When("sesjonen lagres i Valkey") {
            Then("utløper den og kan ikke lagres på nytt") {
                val session = writer.createSession().apply {
                    maxInactiveInterval = ofSeconds(1)
                    lastAccessedTime = now().minusSeconds(2)
                }
                writer.save(session)
                reader.findById(session.id).shouldBeNull()
                shouldThrow<IllegalStateException> { writer.save(session) }
            }
        }
    }

    Given("en sesjon lagret i det tidligere Spring Session Redis-formatet") {
        When("Valkey-sesjonslageret leser og oppdaterer sesjonen") {
            Then("kan det lese og fjerne det eksisterende attributtet") {
                val id = UUID.randomUUID().toString()
                val key = "spring:session:sessions:$id"
                val existingFormat = ValkeyTemplate<String, Any>().apply {
                    setConnectionFactory(requireNotNull(connectionFactory))
                    keySerializer = ValkeySerializer.string()
                    hashKeySerializer = ValkeySerializer.string()
                    afterPropertiesSet()
                }
                val now = now().toEpochMilli()
                existingFormat.opsForHash<String, Any>().putAll(
                    key,
                    mapOf(
                        "creationTime" to now,
                        "lastAccessedTime" to now,
                        "maxInactiveInterval" to 1800,
                        "sessionAttr:principal" to "user",
                    ),
                )

                val session = requireNotNull(reader.findById(id))
                session.getAttribute<String>("principal") shouldBe "user"
                session.removeAttribute("principal")
                reader.save(session)
                existingFormat.opsForHash<String, Any>().hasKey(key, "sessionAttr:principal") shouldBe false
                reader.deleteById(id)
            }
        }
    }
})
