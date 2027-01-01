package app.kiiro.screens.record

import app.kiiro.data.repository.Book
import app.kiiro.domain.addDays
import app.kiiro.screens.navigation.Route

private val amountPattern = Regex("""^\$?(\d[\d,]*(?:\.\d{1,2})?)元?$""")
private val daysAgo = mapOf("今天" to 0, "昨天" to -1, "前天" to -2)
private val spaces = Regex("\\s+")

private inline fun <T> List<T>.matching(word: String, name: (T) -> String): T? {
    val names = map { it to name(it).lowercase().replace(" ", "") }
    return (names.find { it.second == word } ?: names.find { word.length > 1 && word in it.second })?.first
}

fun parseQuickEntry(text: String, book: Book, today: String): Route.Record {
    var result = Route.Record()
    val rest = mutableListOf<String>()
    for (raw in text.trim().split(spaces).filter { it.isNotEmpty() }) {
        val word = raw.lowercase()
        val amount = if (result.amount == null) amountPattern.find(word)?.groupValues?.get(1) else null
        val days = daysAgo[word]
        if (amount != null) {
            result = result.copy(amount = amount.replace(",", "").toDouble())
            continue
        }
        if (days != null) {
            result = result.copy(date = addDays(today, days))
            continue
        }
        val channel = if (result.channelId == null) book.channels.matching(word) { it.name } else null
        val tool = if (channel == null && result.paymentToolId == null) book.tools.matching(word) { it.name } else null
        val card = if (channel == null && tool == null && result.cardId == null) book.ownedCards.matching(word) { it.name } else null
        when {
            channel != null -> result = result.copy(channelId = channel.id)
            tool != null -> result = result.copy(paymentToolId = tool.id)
            card != null -> result = result.copy(cardId = card.id)
            else -> rest += raw
        }
    }
    return if (rest.isEmpty()) result else result.copy(note = rest.joinToString(" "))
}
