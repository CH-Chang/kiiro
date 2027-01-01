package app.kiiro.screens.cards

import app.kiiro.data.model.Card
import app.kiiro.data.model.CardSecrets
import app.kiiro.domain.expiryStatus
import java.text.Collator
import java.util.Locale

enum class ExpiryFilter(val title: String) {
    Any("不限"),
    Quarter("三個月內到期"),
    Year("一年內到期"),
    Expired("已到期"),
    Unknown("未填到期日"),
}

enum class CardOrder(val title: String) { Bank("依銀行"), Expiry("最快到期"), Statement("依結帳日") }

data class CardView(val bank: String = "", val expiry: ExpiryFilter = ExpiryFilter.Any, val order: CardOrder = CardOrder.Bank)

private val collator = Collator.getInstance(Locale.TRADITIONAL_CHINESE)
private val byBank = Comparator.comparing<Card, String>({ it.bankName }, collator).thenComparing({ it.name }, collator)

private fun ExpiryFilter.accepts(days: Int?) = when (this) {
    ExpiryFilter.Any -> true
    ExpiryFilter.Unknown -> days == null
    ExpiryFilter.Expired -> days != null && days < 0
    ExpiryFilter.Quarter -> days != null && days in 0..90
    ExpiryFilter.Year -> days != null && days in 0..365
}

fun viewCards(cards: List<Card>, secrets: Map<String, CardSecrets>, view: CardView, today: String): List<Card> {
    val daysLeft = cards.associate { card ->
        card.id to secrets[card.id]?.expiry?.takeIf { it.isNotEmpty() }?.let { expiryStatus(it, today).daysLeft }
    }
    val order = when (view.order) {
        CardOrder.Bank -> byBank
        CardOrder.Expiry -> compareBy<Card> { daysLeft[it.id] ?: Int.MAX_VALUE }.then(byBank)
        CardOrder.Statement -> compareBy<Card> { it.statementDay }.then(byBank)
    }
    return cards.filter { (view.bank.isEmpty() || it.bankName == view.bank) && view.expiry.accepts(daysLeft[it.id]) }.sortedWith(order)
}
