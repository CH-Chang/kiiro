package app.kiiro.screens.registration

import app.kiiro.data.model.Card
import app.kiiro.data.model.Rule
import app.kiiro.data.model.toDomain
import app.kiiro.data.reminders.Reminder
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.addDays
import app.kiiro.domain.isRequirementMet
import app.kiiro.domain.periodKey
import app.kiiro.domain.periodRange

private const val BEGINNING = "2000-01-01"
private const val UPCOMING_PERIODS = 3
private const val WARNING_DAYS = 3

data class Registration(val card: Card, val rule: Rule, val until: String?)

private fun rangeOf(period: RewardPeriod, card: Card, today: String) =
    (if (period == RewardPeriod.Month) null else card.statementDay).let { periodRange(periodKey(today, it), it) }

fun requirementStart(card: Card, rule: Rule, today: String): String {
    val period = checkNotNull(rule.requirement).period
    return if (period == RewardPeriod.Campaign) rule.startDate ?: BEGINNING else rangeOf(period, card, today).from
}

private data class Window(val from: String, val to: String?)

private fun windowOn(card: Card, rule: Rule, date: String): Window {
    val period = checkNotNull(rule.requirement).period
    if (period == RewardPeriod.Campaign) return Window(rule.startDate ?: date, rule.endDate)
    val range = rangeOf(period, card, date)
    return Window(maxOf(range.from, rule.startDate ?: range.from), minOf(range.to, rule.endDate ?: range.to))
}

fun pendingRegistrations(cards: List<Card>, today: String): List<Registration> = cards.flatMap { card ->
    card.rules
        .filter { it.requirement != null && (it.startDate ?: today) <= today && (it.endDate ?: today) >= today }
        .filterNot { it.toDomain().isRequirementMet(card.statementDay, today) }
        .map { Registration(card, it, windowOn(card, it, today).to) }
}.sortedBy { it.until ?: "9999" }

private data class Occasion(val date: String, val ending: Boolean, val name: String) {
    val id get() = date.replace("-", "").toInt() * 10 + if (ending) 1 else 0
}

private fun occasions(card: Card, rule: Rule, today: String): List<Occasion> = buildList {
    val name = "${card.name} ${rule.name}"
    val reward = rule.toDomain()
    var date = maxOf(rule.startDate ?: today, today)
    repeat(UPCOMING_PERIODS) {
        if (date > (rule.endDate ?: date)) return@buildList
        val (from, to) = windowOn(card, rule, date)
        if (!reward.isRequirementMet(card.statementDay, date)) {
            add(Occasion(from, ending = false, name))
            to?.let { addDays(it, -WARNING_DAYS) }?.takeIf { it > from }?.let { add(Occasion(it, ending = true, name)) }
        }
        if (to == null || rule.requirement?.period == RewardPeriod.Campaign) return@buildList
        date = addDays(to, 1)
    }
}

fun upcomingReminders(cards: List<Card>, today: String): List<Reminder> = cards
    .flatMap { card -> card.rules.filter { it.requirement != null && (it.endDate ?: today) >= today }.flatMap { occasions(card, it, today) } }
    .filter { it.date >= today }
    .groupBy { it.id }
    .toSortedMap()
    .map { (id, group) ->
        val title = if (group.first().ending) "${group.size} 個活動快截止,還沒登錄" else "${group.size} 個活動可以登錄了"
        Reminder(id, group.first().date, title, group.joinToString("、") { it.name })
    }
