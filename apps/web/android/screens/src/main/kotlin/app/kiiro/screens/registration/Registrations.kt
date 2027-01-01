package app.kiiro.screens.registration

import app.kiiro.data.model.Card
import app.kiiro.data.model.Rule
import app.kiiro.data.model.toDomain
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.isRequirementMet
import app.kiiro.domain.periodKey
import app.kiiro.domain.periodRange

private const val BEGINNING = "2000-01-01"

data class Registration(val card: Card, val rule: Rule, val until: String?)

private fun rangeOf(period: RewardPeriod, card: Card, today: String) =
    (if (period == RewardPeriod.Month) null else card.statementDay).let { periodRange(periodKey(today, it), it) }

fun requirementStart(card: Card, rule: Rule, today: String): String {
    val period = checkNotNull(rule.requirement).period
    return if (period == RewardPeriod.Campaign) rule.startDate ?: BEGINNING else rangeOf(period, card, today).from
}

private fun deadline(card: Card, rule: Rule, today: String): String? {
    val period = checkNotNull(rule.requirement).period
    if (period == RewardPeriod.Campaign) return rule.endDate
    return listOfNotNull(rangeOf(period, card, today).to, rule.endDate).min()
}

fun pendingRegistrations(cards: List<Card>, today: String): List<Registration> = cards.flatMap { card ->
    card.rules
        .filter { it.requirement != null && (it.startDate ?: today) <= today && (it.endDate ?: today) >= today }
        .filterNot { it.toDomain().isRequirementMet(card.statementDay, today) }
        .map { Registration(card, it, deadline(card, it, today)) }
}.sortedBy { it.until ?: "9999" }
