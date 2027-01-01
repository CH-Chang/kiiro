package app.kiiro.screens.record

import app.kiiro.data.model.Card
import app.kiiro.data.model.Channel
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Quote
import app.kiiro.domain.daysBetween
import app.kiiro.domain.rulesForChannel
import app.kiiro.domain.weekdayOf
import kotlin.math.pow

const val HISTORY_DAYS = 56
private const val HALF_LIFE = 28.0
private const val SAME_WEEKDAY = 1.5
private const val SAME_CHANNEL = 3.0

private fun <K : Any> tally(entries: List<Entry>, today: String, keyOf: (Entry) -> K?, bonus: (Entry) -> Double = { 1.0 }): Map<K, Double> {
    val totals = mutableMapOf<K, Double>()
    for (entry in entries) {
        val key = keyOf(entry) ?: continue
        val recency = 0.5.pow(daysBetween(entry.date, today) / HALF_LIFE)
        val weekday = if (weekdayOf(entry.date) == weekdayOf(today)) SAME_WEEKDAY else 1.0
        totals[key] = totals.getOrDefault(key, 0.0) + recency * weekday * bonus(entry)
    }
    return totals
}

fun rankChannels(
    channels: List<Channel>,
    entries: List<Entry>,
    nearby: List<Channel>,
    cards: List<Card>,
    today: String,
): List<Channel> {
    val closeness = nearby.withIndex().associate { (index, channel) -> channel.id to nearby.size - index }
    val visits = tally(entries, today, Entry::channelName)
    val rates = channels.associate { channel ->
        channel.id to cards
            .flatMap { it.rewards.rulesForChannel(channel.id, channel.categoryId, today) }
            .filter { channel.id in it.match.channelIds }
            .maxOfOrNull { it.rate * it.unitValue }
    }
    return channels.sortedWith(
        compareByDescending<Channel> { closeness[it.id] ?: 0 }
            .thenByDescending { visits[it.name] ?: 0.0 }
            .thenByDescending { rates[it.id] ?: 0.0 },
    )
}

fun rankCards(cards: List<Card>, quotes: Map<String, Quote>, entries: List<Entry>, channelName: String?, today: String): List<Card> {
    val uses = tally(
        entries,
        today,
        keyOf = { entry -> entry.card?.let { it.bankName to it.name } },
        bonus = { if (it.channelName == channelName) SAME_CHANNEL else 1.0 },
    )
    return cards.sortedWith(
        compareByDescending<Card> { card -> quotes[card.id]?.let { it.saved - it.fee } ?: 0.0 }
            .thenByDescending { uses[it.bankName to it.name] ?: 0.0 },
    )
}

fun <T> shortlist(ranked: List<T>, selected: T?, limit: Int): List<T> {
    val top = ranked.take(limit)
    return if (selected == null || selected !in ranked || selected in top) top else listOf(selected) + top.dropLast(1)
}
