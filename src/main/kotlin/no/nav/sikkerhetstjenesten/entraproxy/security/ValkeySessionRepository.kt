package no.nav.sikkerhetstjenesten.entraproxy.security

import io.valkey.springframework.data.valkey.connection.ReturnType.INTEGER
import io.valkey.springframework.data.valkey.connection.ValkeyConnectionFactory
import io.valkey.springframework.data.valkey.core.ValkeyCallback
import io.valkey.springframework.data.valkey.core.ValkeyTemplate
import io.valkey.springframework.data.valkey.serializer.JdkSerializationValkeySerializer
import io.valkey.springframework.data.valkey.serializer.ValkeySerializer
import no.nav.sikkerhetstjenesten.entraproxy.security.ValkeySessionRepository.ValkeySession
import org.springframework.core.io.ClassPathResource
import org.springframework.session.MapSession
import org.springframework.session.Session
import org.springframework.session.SessionRepository
import java.lang.Math.toIntExact
import java.time.Duration
import java.time.Duration.ofSeconds
import java.time.Instant
import java.time.Instant.ofEpochMilli

class ValkeySessionRepository(connectionFactory: ValkeyConnectionFactory) :
    SessionRepository<ValkeySession> {

    private val serializer = JdkSerializationValkeySerializer(javaClass.classLoader)
    private val valkey = ValkeyTemplate<String, Any>().apply {
        setConnectionFactory(connectionFactory)
        keySerializer = ValkeySerializer.string()
        hashKeySerializer = ValkeySerializer.string()
        hashValueSerializer = serializer
        afterPropertiesSet()
    }

    override fun createSession() = ValkeySession(MapSession(), null)

    override fun findById(id: String): ValkeySession? {
        val fields = valkey.opsForHash<String, Any>().entries(key(id))
        if (fields.isEmpty()) return null

        val session = MapSession(id).apply {
            creationTime = ofEpochMilli(fields.getValue(CREATED) as Long)
            lastAccessedTime = ofEpochMilli(fields.getValue(ACCESSED) as Long)
            maxInactiveInterval = ofSeconds((fields.getValue(INTERVAL) as Int).toLong())
            fields.forEach { [field, value] ->
                if (field.startsWith(ATTRIBUTE_PREFIX)) setAttribute(field.removePrefix(ATTRIBUTE_PREFIX), value)
            }
        }
        return if (session.isExpired) null else ValkeySession(session, id)
    }

    override fun save(session: ValkeySession) {
        val previousId = session.persistedId
        val expiresAt = if (session.maxInactiveInterval.isNegative) {
            "persist"
        } else {
            session.lastAccessedTime.plusSeconds(session.maxInactiveInterval.seconds).toEpochMilli().toString()
        }
        val fields = if (previousId == null) {
            buildMap {
                put(CREATED, session.creationTime.toEpochMilli())
                put(ACCESSED, session.lastAccessedTime.toEpochMilli())
                put(INTERVAL, session.maxInactiveInterval.seconds.toInt())
                putAll(session.changes)
            }
        } else {
            session.changes
        }
        val updates = fields.filterValues { it != null }
        val args = buildList {
            add(key(session.id).encodeToByteArray())
            if (previousId != null && previousId != session.id) add(key(previousId).encodeToByteArray())
            add(if (previousId == null) "new".encodeToByteArray() else "existing".encodeToByteArray())
            add(expiresAt.encodeToByteArray())
            add(updates.size.toString().encodeToByteArray())
            updates.forEach { [field, value] ->
                add(field.encodeToByteArray())
                add(requireNotNull(serializer.serialize(value)))
            }
            fields.filterValues { it == null }.keys.forEach { add(it.encodeToByteArray()) }
        }
        val keyCount = if (previousId != null && previousId != session.id) 2 else 1
        val saved = valkey.execute(ValkeyCallback<Long> { connection ->
            connection.scriptingCommands().eval(SAVE_SCRIPT, INTEGER, keyCount, *args.toTypedArray())
        })
        check(saved == 1L) { "Session no longer exists or the new session ID is already in use" }
        session.persistedId = session.id
        session.changes.clear()
    }

    override fun deleteById(id: String) {
        valkey.delete(key(id))
    }

    class ValkeySession internal constructor(
        private val session: MapSession,
        internal var persistedId: String?,
    ) : Session by session {
        internal val changes = mutableMapOf<String, Any?>()

        override fun setLastAccessedTime(lastAccessedTime: Instant) {
            session.lastAccessedTime = lastAccessedTime
            changes[ACCESSED] = lastAccessedTime.toEpochMilli()
        }

        override fun setMaxInactiveInterval(interval: Duration) {
            val seconds = toIntExact(interval.seconds)
            session.maxInactiveInterval = ofSeconds(seconds.toLong())
            changes[INTERVAL] = seconds
        }

        override fun setAttribute(attributeName: String, attributeValue: Any) {
            session.setAttribute(attributeName, attributeValue)
            changes[ATTRIBUTE_PREFIX + attributeName] = attributeValue
        }

        override fun removeAttribute(attributeName: String) {
            session.removeAttribute(attributeName)
            changes[ATTRIBUTE_PREFIX + attributeName] = null
        }
    }

    private companion object {
        const val CREATED = "creationTime"
        const val ACCESSED = "lastAccessedTime"
        const val INTERVAL = "maxInactiveInterval"
        const val ATTRIBUTE_PREFIX = "sessionAttr:"
        val SAVE_SCRIPT = ClassPathResource("scripts/save-session.lua").contentAsByteArray

        fun key(id: String) = "spring:session:sessions:$id"
    }
}
