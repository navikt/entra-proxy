package no.nav.sikkerhetstjenesten.entraproxy.graph

import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.read.ListAppender
import io.kotest.assertions.throwables.shouldThrow
import io.kotest.core.spec.style.FunSpec
import io.kotest.matchers.shouldBe
import io.kotest.matchers.string.shouldMatch
import no.nav.sikkerhetstjenesten.entraproxy.graph.client.RequestTimingInterceptor
import org.slf4j.LoggerFactory.getLogger
import org.springframework.http.HttpMethod.GET
import org.springframework.http.HttpStatus.OK
import org.springframework.http.HttpStatus.TOO_MANY_REQUESTS
import org.springframework.mock.http.client.MockClientHttpRequest
import org.springframework.mock.http.client.MockClientHttpResponse
import java.io.IOException
import java.net.URI

class EntraRequestTimingInterceptorTest : FunSpec({
    val logger = getLogger(RequestTimingInterceptor::class.java) as Logger
    val request = MockClientHttpRequest(GET, URI.create("https://example.test/users?filter=ident"))
    val body = byteArrayOf()

    fun medLogg(test: (List<ILoggingEvent>) -> Unit) {
        val appender = ListAppender<ILoggingEvent>().apply { start() }
        logger.addAppender(appender)
        try {
            test(appender.list)
        } finally {
            logger.detachAppender(appender)
            appender.stop()
        }
    }

    listOf(OK, TOO_MANY_REQUESTS).forEach { status ->
        test("logger varighet og HTTP ${status.value()} uten å endre responsen") {
            medLogg { events ->
                val response = MockClientHttpResponse(body, status)
                RequestTimingInterceptor.intercept(request, body) { _, _ -> response } shouldBe response
                events.single().formattedMessage shouldMatch
                    Regex("Entra Graph-kall GET svarte med HTTP ${status.value()} etter \\d+ms")
            }
        }
    }

    test("logger varighet uten HTTP-status og lar transportfeilen gå videre") {
        medLogg { events ->
            val feil = IOException("Tilkobling feilet")
            shouldThrow<IOException> {
                RequestTimingInterceptor.intercept(request, body) { _, _ -> throw feil }
            } shouldBe feil
            events.single().formattedMessage shouldMatch
                Regex("Entra Graph-kall GET feilet etter \\d+ms")
        }
    }
})
