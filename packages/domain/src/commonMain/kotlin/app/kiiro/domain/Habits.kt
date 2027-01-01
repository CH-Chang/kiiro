package app.kiiro.domain

import kotlin.math.abs
import kotlin.math.pow
import kotlin.time.Instant

const val HABIT_WINDOW_DAYS = 56

private const val HALF_LIFE_DAYS = 28.0
private const val NEARBY_MINUTES = 90
private const val MINUTES_PER_DAY = 1_440
private const val MINIMUM_DAYS = 3
private const val MINIMUM_LIKELIHOOD = 0.5
private const val RECENT_ENTRIES = 5
private const val MAX_SUGGESTIONS = 3

data class RecordedPurchase(
    val channelId: String?,
    val channelName: String,
    val cardId: String?,
    val paymentToolId: String,
    val note: String,
    val amount: Double,
    val date: IsoDate,
    val recordedAt: Instant,
)

data class PurchaseSuggestion(
    val channelId: String?,
    val channelName: String,
    val note: String,
    val amount: Double,
    val cardId: String?,
    val paymentToolId: String,
    val days: Int,
)

private data class Regularity(val days: Int, val likelihood: Double)

private fun isNearby(first: Int, second: Int): Boolean {
    val gap = abs(first - second)
    return minOf(gap, MINUTES_PER_DAY - gap) <= NEARBY_MINUTES
}

private fun isWeekend(date: IsoDate) = weekdayOf(date) % 6 == 0

private fun regularityOf(hits: Set<IsoDate>, today: IsoDate, isSimilar: (IsoDate) -> Boolean): Regularity {
    var hit = 0.0
    var total = 0.0
    generateSequence(hits.min()) { addDays(it, 1) }.takeWhile { it < today }.filter(isSimilar).forEach { date ->
        val weight = 0.5.pow(daysBetween(date, today) / HALF_LIFE_DAYS)
        total += weight
        if (date in hits) hit += weight
    }
    return Regularity(hits.count(isSimilar), if (total > 0) hit / total else 0.0)
}

private fun commonNote(items: List<RecordedPurchase>): String {
    val (note, count) = items.groupingBy { it.note }.eachCount().maxBy { it.value }
    return if (count * 2 >= items.size) note else ""
}

private fun suggestionFrom(items: List<RecordedPurchase>, today: IsoDate): Pair<Regularity, PurchaseSuggestion>? {
    val hits = items.map { it.date }.toSet()
    if (today in hits) return null
    val regularity = listOf<(IsoDate) -> Boolean>(
        { weekdayOf(it) == weekdayOf(today) },
        { isWeekend(it) == isWeekend(today) },
    )
        .map { regularityOf(hits, today, it) }
        .filter { it.days >= MINIMUM_DAYS && it.likelihood >= MINIMUM_LIKELIHOOD }
        .maxByOrNull { it.likelihood } ?: return null
    val recent = items.sortedByDescending { it.recordedAt }.take(RECENT_ENTRIES)
    val latest = recent.first()
    return regularity to PurchaseSuggestion(
        channelId = latest.channelId,
        channelName = latest.channelName,
        note = commonNote(recent),
        amount = recent.map { it.amount }.sorted()[recent.size / 2],
        cardId = latest.cardId,
        paymentToolId = latest.paymentToolId,
        days = regularity.days,
    )
}

fun suggestPurchases(history: List<RecordedPurchase>, now: Instant): List<PurchaseSuggestion> {
    val today = todayInTaipei(now)
    val minute = minuteOfDayInTaipei(now)
    val oldest = addDays(today, -HABIT_WINDOW_DAYS)
    return history
        .filter { it.date >= oldest && todayInTaipei(it.recordedAt) == it.date }
        .filter { isNearby(minuteOfDayInTaipei(it.recordedAt), minute) }
        .groupBy { it.channelId ?: it.note }
        .filterKeys { it.isNotEmpty() }
        .values
        .mapNotNull { suggestionFrom(it, today) }
        .sortedWith(compareByDescending<Pair<Regularity, *>> { it.first.likelihood }.thenByDescending { it.first.days })
        .take(MAX_SUGGESTIONS)
        .map { it.second }
}
