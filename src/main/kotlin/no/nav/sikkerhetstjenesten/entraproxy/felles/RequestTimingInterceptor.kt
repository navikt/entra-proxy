package no.nav.sikkerhetstjenesten.entraproxy.felles

import org.slf4j.LoggerFactory.getLogger
import org.springframework.http.HttpRequest
import org.springframework.http.client.ClientHttpRequestExecution
import org.springframework.http.client.ClientHttpRequestInterceptor
import org.springframework.http.client.ClientHttpResponse
import java.io.IOException
import kotlin.time.TimeSource.Monotonic

internal class RequestTimingInterceptor(private val backend: String) : ClientHttpRequestInterceptor {

    private val log = getLogger(javaClass)

    override fun intercept(req: HttpRequest, body: ByteArray, exec: ClientHttpRequestExecution): ClientHttpResponse {
        val start = Monotonic.markNow()
        return runCatching {
            exec.execute(req, body)
        }.onSuccess {
            log.info("{}-kall {} svarte med {} etter {}ms",
                backend, req.method, it.statusCode.value(), start.elapsedNow().inWholeMilliseconds)
        }.onFailure {
            if (it is IOException) {
                log.info("{}-kall {} feilet etter {}ms",
                    backend, req.method, start.elapsedNow().inWholeMilliseconds)
            }
        }.getOrThrow()
    }
}
