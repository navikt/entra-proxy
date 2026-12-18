package no.nav.sikkerhetstjenesten.entraproxy.nom

import no.nav.sikkerhetstjenesten.entraproxy.felles.RequestTimingInterceptor
import no.nav.sikkerhetstjenesten.entraproxy.nom.NomGraphQLConfig.Companion.NOMGRAPH
import no.nav.sikkerhetstjenesten.felles.NoCoverageAnalysis
import no.nav.sikkerhetstjenesten.felles.graphql.GraphQLLoggingInterceptor
import no.nav.sikkerhetstjenesten.felles.rest.HttpStandardClientInterceptors
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder.httpComponents
import org.springframework.boot.http.client.HttpClientSettings.defaults
import org.springframework.boot.http.client.HttpComponentsClientHttpRequestFactoryBuilder
import org.springframework.boot.http.client.autoconfigure.ClientHttpRequestFactoryBuilderCustomizer
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.graphql.client.HttpSyncGraphQlClient.builder
import org.springframework.security.oauth2.client.OAuth2AuthorizationFailureHandler
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientManager
import org.springframework.security.oauth2.client.web.client.OAuth2ClientHttpRequestInterceptor
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClient.Builder
import java.time.Duration

@Configuration
@NoCoverageAnalysis
class NomBeanConfig {


    @Bean
    @Qualifier(NOMGRAPH)
    fun nomGraphRestClient(builder: Builder, cfg: NomGraphQLConfig,
                           factoryBuilderCustomizer: ClientHttpRequestFactoryBuilderCustomizer<HttpComponentsClientHttpRequestFactoryBuilder>,
                           @Value($$"${spring.http.clients.connect-timeout:3s}") connectTimeout: Duration,
                           interceptors: HttpStandardClientInterceptors,
                           mgr: OAuth2AuthorizedClientManager, failureHandler: OAuth2AuthorizationFailureHandler) =
        builder
            .requestFactory(
                factoryBuilderCustomizer
                    .customize(httpComponents())
                    .build(defaults()
                        .withConnectTimeout(connectTimeout)
                        .withReadTimeout(cfg.lesetimeout)))
            .requestInterceptors {
                interceptors.configure(it)
                it.add(OAuth2ClientHttpRequestInterceptor(mgr).apply {
                    setClientRegistrationIdResolver { NOMGRAPH }
                    setAuthorizationFailureHandler(failureHandler)
                })
                it.add(RequestTimingInterceptor("NOM"))
            }
            .build()

    @Bean
    @Qualifier(NOMGRAPH)
    fun nomGraphSyncGraphQLClient(@Qualifier(NOMGRAPH) client: RestClient, cfg: NomGraphQLConfig) =
        builder(client)
            .url(cfg.baseUri)
            .interceptors {
                it.addFirst(GraphQLLoggingInterceptor())
            }.build()
}
