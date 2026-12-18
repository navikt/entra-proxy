package no.nav.sikkerhetstjenesten.entraproxy.graph.client

import org.slf4j.LoggerFactory.getLogger
import org.springframework.http.HttpRequest
import org.springframework.http.client.ClientHttpRequestExecution
import org.springframework.http.client.ClientHttpRequestInterceptor
import org.springframework.http.client.ClientHttpResponse
import java.io.IOException
import kotlin.time.TimeSource.Monotonic

internal object RequestTimingInterceptor : ClientHttpRequestInterceptor {

    private val log = getLogger(javaClass)

    override fun intercept(req: HttpRequest, body: ByteArray, exec: ClientHttpRequestExecution): ClientHttpResponse {
        val start = Monotonic.markNow()
        return runCatching {
            exec.execute(req, body)
        }.onSuccess {
            log.info("Entra Graph-kall {} svarte med {} etter {}ms",
                req.method, it.statusCode.value(), start.elapsedNow().inWholeMilliseconds)
        }.onFailure {
            if (it is IOException) {
                log.info("Entra Graph-kall {} feilet etter {}ms",
                    req.method, start.elapsedNow().inWholeMilliseconds)
            }
        }.getOrThrow()
    }
}
