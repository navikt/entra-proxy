package no.nav.sikkerhetstjenesten.entraproxy.tilgang

import no.nav.sikkerhetstjenesten.entraproxy.felles.PageNotFoundHandler
import no.nav.sikkerhetstjenesten.entraproxy.felles.RootPagesConfigurer
import no.nav.sikkerhetstjenesten.entraproxy.graph.exceptions.EntraExceptionHandler
import no.nav.sikkerhetstjenesten.entraproxy.security.ApiAuthenticationEntryPoint
import no.nav.sikkerhetstjenesten.entraproxy.security.ApiAuthorityAndRoleAddingJwtAuthenticationConverter
import no.nav.sikkerhetstjenesten.entraproxy.security.ApiSecurityBeanConfig
import no.nav.sikkerhetstjenesten.entraproxy.security.ClientSecurityBeanConfig
import no.nav.sikkerhetstjenesten.entraproxy.security.UtforskerSecurityBeanConfig
import no.nav.sikkerhetstjenesten.felles.cache.CacheAutoConfiguration
import no.nav.sikkerhetstjenesten.felles.notifikasjon.NotificationAutoConfiguration
import no.nav.sikkerhetstjenesten.felles.rest.DefaultRestErrorHandler
import no.nav.sikkerhetstjenesten.felles.rest.HttpStandardClientInterceptors
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.context.annotation.Import
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity

@SpringBootApplication(exclude = [CacheAutoConfiguration::class])
@EnableMethodSecurity
@Import(
    EnhetController::class,
    TemaController::class,
    AnsattController::class,
    EntraGruppeController::class,
    EntraMailController::class,
    NomController::class,
    CacheController::class,
    EntraExceptionHandler::class,
    PageNotFoundHandler::class,
    RootPagesConfigurer::class,
    ApiAuthorityAndRoleAddingJwtAuthenticationConverter::class,
    ApiAuthenticationEntryPoint::class,
    ApiSecurityBeanConfig::class,
    ClientSecurityBeanConfig::class,
    UtforskerSecurityBeanConfig::class,
    NotificationAutoConfiguration::class,
    HttpStandardClientInterceptors::class,
    DefaultRestErrorHandler::class)
class SecurityTestApplication
