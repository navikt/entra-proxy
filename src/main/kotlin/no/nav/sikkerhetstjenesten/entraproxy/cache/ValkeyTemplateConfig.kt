package no.nav.sikkerhetstjenesten.entraproxy.cache

import io.valkey.springframework.data.valkey.connection.ValkeyConnectionFactory
import io.valkey.springframework.data.valkey.core.StringValkeyTemplate
import io.valkey.springframework.data.valkey.core.script.DefaultScriptExecutor
import io.valkey.springframework.data.valkey.serializer.ValkeySerializer
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration(proxyBeanMethods = false)
class ValkeyTemplateConfig {
    @Bean
    fun stringValkeyTemplate(connectionFactory: ValkeyConnectionFactory) =
        StringValkeyTemplate(connectionFactory).apply {
            setScriptExecutor(object : DefaultScriptExecutor<String>(this) {
                override fun <T : Any> deserializeResult(resultSerializer: ValkeySerializer<T>, result: Any?): T? =
                    super.deserializeResult(resultSerializer, if (result is Array<*>) result.asList() else result)
            })
        }
}
