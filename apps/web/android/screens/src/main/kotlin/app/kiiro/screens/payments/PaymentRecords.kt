package app.kiiro.screens.payments

import android.content.Context
import android.content.Intent
import app.kiiro.data.model.Channel
import app.kiiro.data.payments.DetectedPayment
import app.kiiro.data.payments.PaymentInbox
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.navigation.Route
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import kotlin.time.Instant
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val spaces = Regex("\\s")

private fun String.compact() = lowercase().replace(spaces, "")

fun DetectedPayment.toRecord(channels: List<Channel>, lastFourByCard: Map<String, String>): Route.Record {
    val content = "$item $text".compact()
    val channel = channels.filter { it.name.compact() in content }.maxByOrNull { it.name.length }
    val card = lastFourByCard.entries.find { (_, lastFour) ->
        lastFour.isNotEmpty() && Regex("(?<!\\d)${Regex.escape(lastFour)}(?!\\d)").containsMatchIn(text)
    }
    return Route.Record(
        amount = amount,
        date = todayInTaipei(Instant.fromEpochMilliseconds(postedAt)),
        note = item.takeIf { it.isNotEmpty() && it != channel?.name },
        cardId = card?.key,
        channelId = channel?.id,
        paymentToolId = paymentToolId.ifEmpty { null },
    )
}

class PaymentRecords @Inject constructor(
    @ApplicationContext private val context: Context,
    private val ledgerBook: LedgerBook,
    private val secrets: CardSecretRepository,
) {
    fun take(intent: Intent): DetectedPayment? = PaymentInbox.take(context, intent)

    suspend fun resolve(payment: DetectedPayment): Route.Record {
        val book = ledgerBook.book.map { it.data }.filterNotNull().first()
        val saved = secrets.observe(book.ownedCards).first()
        return payment.toRecord(book.channels, saved.mapValues { it.value.lastFour })
    }
}
