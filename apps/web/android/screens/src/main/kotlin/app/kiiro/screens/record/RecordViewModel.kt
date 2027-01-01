package app.kiiro.screens.record

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.lifecycle.viewModelScope
import app.kiiro.data.KiiroException
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Quote
import app.kiiro.data.model.TransactionInput
import app.kiiro.data.nearby.NearbyChannels
import app.kiiro.data.nearby.NearbyRepository
import app.kiiro.data.repository.Book
import app.kiiro.data.repository.ChannelRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.domain.DateRange
import app.kiiro.domain.Region
import app.kiiro.domain.addDays
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.ActionViewModel
import app.kiiro.screens.navigation.Route
import dagger.hilt.android.lifecycle.HiltViewModel
import java.util.UUID
import javax.inject.Inject
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

private val settleTime = 250.milliseconds

data class QuoteRequest(val input: TransactionInput, val amount: Double)

data class Comparison(val request: QuoteRequest, val quotes: Map<String, Quote>)

@OptIn(ExperimentalCoroutinesApi::class, FlowPreview::class)
@HiltViewModel
class RecordViewModel @Inject constructor(
    private val ledgerBook: LedgerBook,
    private val transactions: TransactionRepository,
    private val channels: ChannelRepository,
    private val settings: SettingsStore,
    private val nearbyPlaces: NearbyRepository,
) : ActionViewModel() {
    val loading = action()
    val saving = action()
    val removing = action()
    val adding = action()

    val book = ledgerBook.book.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val history = ledgerBook.currentLedger.map { it.id }.distinctUntilChanged().flatMapLatest { id ->
        val today = todayInTaipei()
        transactions.entries(id, DateRange(addDays(today, -HISTORY_DAYS), today)).map { it.data.orEmpty() }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val nearby = nearbyPlaces.nearby.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), NearbyChannels())

    var initial by mutableStateOf<TransactionInput?>(null)
        private set
    var request by mutableStateOf<QuoteRequest?>(null)
    var comparison by mutableStateOf<Comparison?>(null)
        private set
    var comparisonError by mutableStateOf<String?>(null)
        private set

    init {
        viewModelScope.launch {
            snapshotFlow { request }.filterNotNull().debounce(settleTime).collectLatest { request ->
                try {
                    comparison = Comparison(request, transactions.compare(request.input, request.amount).associateBy { it.cardId })
                    comparisonError = null
                } catch (error: KiiroException) {
                    comparisonError = error.message
                }
            }
        }
    }

    fun refresh() = ledgerBook.refresh()

    fun load(route: Route.Record) {
        if (initial != null) return
        loading.run<Unit> {
            initial = if (route.id != null) transactions.get(route.id) else create(route)
        }
    }

    fun save(input: TransactionInput, isNew: Boolean, remembersCard: Boolean, onSaved: (Entry) -> Unit) = saving.run(onSaved) {
        transactions.save(input).also {
            if (isNew && input.date == todayInTaipei()) input.channelId?.let(nearbyPlaces::rememberVisit)
            settings.updatePreferences { saved ->
                if (remembersCard) saved.copy(paymentToolId = input.paymentToolId, cardId = input.cardId, usesBalance = input.cardId == null)
                else saved.copy(paymentToolId = input.paymentToolId)
            }
        }
    }

    fun delete(id: String, onDeleted: () -> Unit) = removing.run<Unit>({ onDeleted() }) { transactions.delete(id) }

    fun addTool(name: String, onAdded: (String) -> Unit) = adding.run(onAdded) { channels.addPaymentTool(name).id }

    private suspend fun create(route: Route.Record): TransactionInput {
        val book: Book = ledgerBook.book.map { it.data }.filterNotNull().first()
        val remembered = settings.settings.first().preferences
        val usesBalance = route.usesBalance || (route.cardId == null && remembered.usesBalance)
        val cardId = route.cardId ?: remembered.cardId
        val card = if (usesBalance) null else book.ownedCards.find { it.id == cardId } ?: book.ownedCards.firstOrNull()
        val ledger = book.writableLedgers.find { it.id == book.ledger?.id } ?: book.writableLedgers.firstOrNull()
        return TransactionInput(
            id = UUID.randomUUID().toString(),
            cardId = card?.id,
            paymentToolId = route.paymentToolId ?: if (card != null || usesBalance) remembered.paymentToolId else "cash",
            channelId = route.channelId,
            amount = route.amount ?: 0.0,
            overseas = book.channels.find { it.id == route.channelId }?.region == Region.Overseas,
            date = route.date ?: todayInTaipei(),
            note = route.note.orEmpty(),
            ledgerIds = listOfNotNull(ledger?.id),
        )
    }
}
