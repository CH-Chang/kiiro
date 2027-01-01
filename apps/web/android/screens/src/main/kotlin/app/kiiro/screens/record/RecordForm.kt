package app.kiiro.screens.record

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.kiiro.data.model.Card
import app.kiiro.data.model.Entry
import app.kiiro.data.model.TransactionInput
import app.kiiro.data.repository.Book
import app.kiiro.design.formatPlain
import app.kiiro.domain.CardKind
import app.kiiro.domain.Region
import app.kiiro.domain.postingDate
import app.kiiro.domain.sourcesOf
import app.kiiro.domain.statementKey

private const val TRIAL_AMOUNT = 1_000.0

class RecordForm(private val initial: TransactionInput, book: Book, val editing: Boolean) {
    var book by mutableStateOf(book)
    var form by mutableStateOf(initial)
        private set
    var amount by mutableStateOf(if (initial.amount > 0) formatPlain(initial.amount) else "")

    private val cards get() = book.cards.filter { it.owned || it.id == initial.cardId }
    private val tool get() = book.tools.find { it.id == form.paymentToolId }

    val sources get() = tool?.sources ?: sourcesOf(form.paymentToolId, form.cardId != null)
    val usesBalance get() = CardKind.Account in sources
    val usable get() = cards.filter { it.kind in sources }

    private val keepsChoice: Boolean
        get() {
            val id = form.cardId ?: return false
            val chosen = cards.find { it.id == id }
            if (chosen != null) return chosen.kind in sources
            val original = book.tools.find { it.id == initial.paymentToolId } ?: return true
            return original.sources.any { it in sources }
        }

    val cardId get() = when {
        keepsChoice -> form.cardId
        usesBalance -> null
        else -> usable.firstOrNull()?.id
    }
    val card: Card? get() = usable.find { it.id == cardId }
    val input get() = form.copy(amount = amount.toDoubleOrNull() ?: 0.0, cardId = cardId)
    val isTrial get() = input.amount <= 0
    val request get() = QuoteRequest(input.copy(note = "", ledgerIds = emptyList(), cardId = null), if (isTrial) TRIAL_AMOUNT else input.amount)

    val selectedLedgers get() = book.writableLedgers.filter { it.id in form.ledgerIds }
    val isLocked get() = editing && initial.ledgerIds.any { id -> book.writableLedgers.none { it.id == id } }
    val canSave get() = !isLocked && input.amount > 0 && form.ledgerIds.isNotEmpty() && tool != null &&
        (sources.isEmpty() || usesBalance || cardId != null)

    val posting: Posting?
        get() {
            val current = card?.takeIf { it.isCard && it.postingDays != null } ?: return null
            val date = postingDate(current.postingDays ?: 0, form.date, form.postedOn)
            return Posting(date, statementKey(date, current.statementDay), isEstimate = form.postedOn == null)
        }

    val rewardNotice: String?
        get() {
            val id = cardId
            val ignored = selectedLedgers.filter { it.ignoreRewards || (id != null && it.ignoresCard(id)) }
            val partial = selectedLedgers.filter { ledger -> id != null && ledger !in ignored && ledger.ignoredRules.any { it.startsWith("$id:") } }
            val parts = listOfNotNull(
                ignored.takeIf { it.isNotEmpty() }?.let { ledgers -> ledgers.joinToString("、") { "「${it.name}」" } + "已忽略回饋" },
                partial.takeIf { it.isNotEmpty() }?.let { ledgers -> ledgers.joinToString("、") { "「${it.name}」" } + "已關閉此卡部分回饋規則" },
            )
            return if (parts.isEmpty()) null else parts.joinToString("；") + ",報表不扣除對應回饋,仍會計入卡片額度。"
        }

    fun update(change: (TransactionInput) -> TransactionInput) {
        form = change(form)
    }

    fun changeDate(date: String) = update { it.copy(date = date, postedOn = it.postedOn?.takeIf { posted -> posted >= date }) }

    fun selectChannel(channelId: String?, region: Region? = regionOf(channelId)) = update {
        val overseas = if (region != null) region == Region.Overseas else it.overseas && regionOf(it.channelId) != Region.Overseas
        it.copy(channelId = channelId, overseas = overseas)
    }

    fun rankedCards(comparison: Comparison?, history: List<Entry>, today: String): List<Card> {
        val channel = book.channels.find { it.id == form.channelId }?.name
        return rankCards(usable, comparison?.quotes.orEmpty(), history, channel, today)
    }

    private fun regionOf(channelId: String?) = book.channels.find { it.id == channelId }?.region
}

data class Posting(val date: String, val statement: String, val isEstimate: Boolean)
