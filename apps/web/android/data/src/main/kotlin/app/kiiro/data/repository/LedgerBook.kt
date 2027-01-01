package app.kiiro.data.repository

import app.kiiro.data.api.Gateway
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Card
import app.kiiro.data.model.Category
import app.kiiro.data.model.Channel
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.PaymentTool
import app.kiiro.data.model.toLink
import app.kiiro.data.settings.SettingsStore
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.shareIn

private const val KEEP_ACTIVE = 5_000L

data class Book(
    val ledgers: List<Ledger>,
    val ledger: Ledger?,
    val cards: List<Card>,
    val channels: List<Channel>,
    val categories: List<Category>,
    val tools: List<PaymentTool>,
) {
    val ownedCards = cards.filter { it.owned }
    val writableLedgers = ledgers.filter { it.isWritable }
    val categoryLinks = categories.map { it.toLink() }
}

@Singleton
class LedgerBook @Inject constructor(private val gateway: Gateway, private val settings: SettingsStore, scope: CoroutineScope) {
    val book: Flow<Loadable<Book>> = combine(
        gateway.query<List<Ledger>>("ledgers/list"),
        gateway.query<List<Card>>("cards/list"),
        gateway.query<List<Channel>>("channels/list"),
        gateway.query<List<Category>>("channels/listCategories"),
        gateway.query<List<PaymentTool>>("paymentTools/list"),
        ::Responses,
    ).combine(settings.settings.map { it.preferences.ledgerId }.distinctUntilChanged()) { responses, ledgerId ->
        Loadable(responses.toBook(ledgerId), responses.error)
    }.distinctUntilChanged().shareIn(scope, SharingStarted.WhileSubscribed(KEEP_ACTIVE), replay = 1)

    val currentLedger = book.map { it.data?.ledger }.filterNotNull().distinctUntilChanged()

    fun refresh() = gateway.refresh()

    suspend fun selectLedger(id: String) = settings.updatePreferences { it.copy(ledgerId = id) }
}

private data class Responses(
    val ledgers: Loadable<List<Ledger>>,
    val cards: Loadable<List<Card>>,
    val channels: Loadable<List<Channel>>,
    val categories: Loadable<List<Category>>,
    val tools: Loadable<List<PaymentTool>>,
) {
    val error = listOf(ledgers, cards, channels, categories, tools).firstNotNullOfOrNull { it.error }

    fun toBook(ledgerId: String?): Book? {
        val all = ledgers.data ?: return null
        return Book(
            ledgers = all,
            ledger = all.find { it.id == ledgerId } ?: all.firstOrNull(),
            cards = cards.data ?: return null,
            channels = channels.data ?: return null,
            categories = categories.data ?: return null,
            tools = tools.data ?: return null,
        )
    }
}
