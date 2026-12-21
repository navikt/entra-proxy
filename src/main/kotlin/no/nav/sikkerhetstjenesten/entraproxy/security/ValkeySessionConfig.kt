package no.nav.sikkerhetstjenesten.entraproxy.security

import io.valkey.springframework.data.valkey.connection.ValkeyConnectionFactory
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.session.config.annotation.web.http.EnableSpringHttpSession

@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(prefix = "spring.data.valkey", name = ["host"])
@EnableSpringHttpSession
class ValkeySessionConfig {
    @Bean
    fun sessionRepository(connectionFactory: ValkeyConnectionFactory) = ValkeySessionRepository(connectionFactory)
}
