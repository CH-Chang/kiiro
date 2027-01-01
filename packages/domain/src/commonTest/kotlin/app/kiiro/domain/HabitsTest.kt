package app.kiiro.domain

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Instant

class HabitsTest {
    private val monday = "2026-10-05"

    private fun at(date: String, time: String) = Instant.parse("${date}T$time:00+08:00")

    private fun buy(date: String) =
        RecordedPurchase("store", "街角超商", "card", "line-pay", "午餐", 120.0, date, at(date, "12:10"))

    @Test
    fun suggestsAWeeklyPurchaseAroundTheSameTime() {
        val history = listOf(7, 14, 21).map { buy(addDays(monday, -it)) }
        assertEquals(listOf(3), suggestPurchases(history, at(monday, "12:40")).map { it.days })
        assertEquals(emptyList(), suggestPurchases(history, at(monday, "18:00")))
        assertEquals(emptyList(), suggestPurchases(history + buy(monday), at(monday, "12:40")))
    }
}
