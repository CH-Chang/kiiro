package app.kiiro.screens.cards

import androidx.lifecycle.viewModelScope
import app.kiiro.data.KiiroException
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardInput
import app.kiiro.data.model.CardSecrets
import app.kiiro.data.model.PlanSwitch
import app.kiiro.data.model.Rule
import app.kiiro.data.model.SpendProgress
import app.kiiro.data.repository.CardRepository
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.domain.CardKind
import app.kiiro.domain.addDays
import app.kiiro.domain.periodRange
import app.kiiro.domain.statementKey
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.ActionViewModel
import app.kiiro.screens.registration.requirementStart
import app.kiiro.screens.rules.keepsConditions
import app.kiiro.screens.rules.withRequirement
import app.kiiro.screens.rules.withRule
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

private fun startOfStatement(statementDay: Int) = periodRange(statementKey(todayInTaipei(), statementDay), statementDay).from

fun Card.currentStatementStart() = startOfStatement(statementDay)

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class CardsViewModel @Inject constructor(
    private val ledgerBook: LedgerBook,
    private val cards: CardRepository,
    private val transactions: TransactionRepository,
    private val secrets: CardSecretRepository,
    private val settings: SettingsStore,
) : ActionViewModel() {
    val book = ledgerBook.book.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val cardSecrets = ledgerBook.book.map { it.data?.cards }.filterNotNull().distinctUntilChanged()
        .flatMapLatest(secrets::observe)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val preferences = settings.settings.map { it.preferences }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val confirming = action()

    fun refresh() = ledgerBook.refresh()

    fun capUsage(card: Card): Flow<Loadable<Map<String, Double>>> = transactions.capUsage(card.id, todayInTaipei())

    fun targetProgress(card: Card): Flow<Loadable<Map<String, SpendProgress>>> = transactions.targetProgress(card.id, todayInTaipei())

    fun showOnlyActive(enabled: Boolean) {
        viewModelScope.launch { settings.updatePreferences { it.copy(activeRulesOnly = enabled) } }
    }

    fun toggleRegistrations() {
        viewModelScope.launch { settings.updatePreferences { it.copy(registrationsCollapsed = !it.registrationsCollapsed) } }
    }

    fun confirm(card: Card, rule: Rule, met: Boolean) = confirming.run<Unit> {
        val today = todayInTaipei()
        val updated = rule.withRequirement(met, card.statementDay, today)
        cards.update(card.id, card.toInput().withRule(updated, rule.id, card.caps.find { it.id == rule.capId }))
        transactions.recalculate(card.id, requirementStart(card, rule, today))
    }

    suspend fun saveMine(card: Card, statementDay: Int, postingDays: Int, note: String, secret: CardSecrets) {
        val input = card.toInput().copy(statementDay = statementDay, postingDays = postingDays, note = note, owned = true)
        val saved = cards.update(card.id, input)
        if ((saved.postingDays ?: 0) != postingDays) throw KiiroException("伺服器版本過舊,入帳天數沒有儲存。請更新伺服器。")
        val before = card.postingDays ?: 0
        if (statementDay != card.statementDay || postingDays != before) {
            transactions.recalculate(card.id, addDays(startOfStatement(statementDay), -maxOf(postingDays, before)))
        }
        secrets.save(card.id, secret)
    }

    suspend fun saveRules(card: Card, input: CardInput): Card {
        val saved = cards.update(card.id, input)
        if (!keepsConditions(input.rules, saved.rules)) throw KiiroException("伺服器版本過舊,部分條件沒有儲存。請更新伺服器。")
        return saved
    }

    suspend fun saveDetails(card: Card?, input: CardInput): Card {
        val saved = if (card == null) cards.create(input) else cards.update(card.id, input)
        if (input.kind == CardKind.Account && saved.kind != CardKind.Account) {
            if (card == null) cards.delete(saved.id)
            throw KiiroException("伺服器版本過舊,不支援帳戶。請更新伺服器。")
        }
        if (card != null && input.rounding != card.rounding) {
            val start = card.currentStatementStart()
            transactions.recalculate(card.id, if (input.rounding.wholeStatement) start else addDays(start, -(card.postingDays ?: 0)))
        }
        return saved
    }

    suspend fun changePlans(card: Card, switches: List<PlanSwitch>, from: String) {
        cards.update(card.id, card.toInput().copy(planSwitches = switches))
        transactions.recalculate(card.id, from)
    }

    suspend fun remove(card: Card) {
        cards.update(card.id, card.toInput().copy(owned = false))
    }

    suspend fun delete(card: Card) = cards.delete(card.id)

    suspend fun recalculate(card: Card, from: String) = transactions.recalculate(card.id, from)
}
