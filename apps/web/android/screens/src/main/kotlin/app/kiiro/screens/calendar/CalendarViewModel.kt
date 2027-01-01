package app.kiiro.screens.calendar

import androidx.lifecycle.viewModelScope
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Entry
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.design.monthRange
import app.kiiro.domain.monthKey
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onStart
import kotlinx.coroutines.flow.stateIn

data class DayTotal(val net: Double, val reward: Double, val entries: List<Entry>)

data class MonthSummary(val month: String, val showsRewards: Boolean, val entries: List<Entry>) {
    val days = entries.groupBy { it.date }.mapValues { (_, entries) ->
        DayTotal(entries.sumOf { it.net }, entries.sumOf { it.reward }, entries)
    }
    val channels = entries.groupingBy { it.channelName }.fold(0.0) { total, entry -> total + entry.net }
        .toList().sortedByDescending { it.second }.take(6)
    val net = entries.sumOf { it.net }
    val reward = entries.sumOf { it.reward }
}

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class CalendarViewModel @Inject constructor(private val book: LedgerBook, private val transactions: TransactionRepository) : ActionViewModel() {
    private val selection = MutableStateFlow(todayInTaipei())
    val selected = selection

    private val loaded = combine(book.currentLedger, selection.map(::monthKey).distinctUntilChanged(), ::Pair)
        .flatMapLatest { (ledger, month) ->
            transactions.entries(ledger.id, monthRange(month)).map { (entries, error) ->
                Loadable(entries?.let { MonthSummary(month, !ledger.ignoreRewards, it) }, error)
            }
        }
        .onStart<Loadable<MonthSummary>?> { emit(null) }

    val summary = combine(loaded, book.book) { month, book -> month ?: book.error?.takeIf { book.data == null }?.let { Loadable(error = it) } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun refresh() = book.refresh()

    fun select(date: String) {
        selection.value = date
    }

    fun showMonth(month: String) {
        val today = todayInTaipei()
        select(if (month == monthKey(today)) today else "$month-01")
    }
}
