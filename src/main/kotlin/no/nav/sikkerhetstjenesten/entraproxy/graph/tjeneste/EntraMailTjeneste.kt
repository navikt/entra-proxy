package no.nav.sikkerhetstjenesten.entraproxy.graph.tjeneste

import no.nav.sikkerhetstjenesten.entraproxy.graph.client.EntraMailClient
import no.nav.sikkerhetstjenesten.felles.notifikasjon.MailRequest
import org.slf4j.LoggerFactory.getLogger
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service

@Service
class EntraMailTjeneste(
    private val client: EntraMailClient,
    @param:Value($$"${graph.mail.avsender}") private val avsender: String) {

    private val log = getLogger(javaClass)

    fun send(request: MailRequest) =
        client.sendMail(avsender, request).also {
            log.info("Sendt mail til {} mottaker(e)", request.message.toRecipients.size)
        }

}





