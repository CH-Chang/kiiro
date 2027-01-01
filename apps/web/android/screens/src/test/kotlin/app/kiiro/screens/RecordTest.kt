package app.kiiro.screens

import app.kiiro.screens.navigation.Route
import app.kiiro.screens.record.digitAt
import app.kiiro.screens.record.parseQuickEntry
import app.kiiro.screens.record.rankChannels
import app.kiiro.screens.record.replaceDigit
import app.kiiro.screens.record.shortlist
import org.junit.Assert.assertEquals
import org.junit.Test

class RecordTest {
    @Test
    fun editsOneDigitAtATime() {
        assertEquals(3, digitAt("1234", 1))
        assertEquals("1294", replaceDigit("1234", 1, 9))
        assertEquals("500", replaceDigit("", 2, 5))
        assertEquals("", replaceDigit("500", 2, 0))
    }

    @Test
    fun readsQuickEntries() {
        val expected = Route.Record(date = "2027-01-14", amount = 1_250.0, note = "晚餐", cardId = "card", channelId = "pxmart", paymentToolId = "line-pay")
        assertEquals(expected, parseQuickEntry("昨天 全聯 1,250元 linepay 測試卡 晚餐", book(), TODAY))
    }

    @Test
    fun ranksVisitedChannelsFirst() {
        val ranked = rankChannels(book().channels, listOf(entry("1", 60.0, channel = "50嵐")), emptyList(), emptyList(), TODAY)
        assertEquals(listOf("tea", "pxmart"), ranked.map { it.id })
    }

    @Test
    fun ranksNearbyChannelsBeforeVisitedOnes() {
        val channels = book().channels
        val ranked = rankChannels(channels, listOf(entry("1", 60.0, channel = "50嵐")), channels.take(1), emptyList(), TODAY)
        assertEquals(listOf("pxmart", "tea"), ranked.map { it.id })
    }

    @Test
    fun keepsTheSelectionInTheShortlist() {
        assertEquals(listOf(1, 2), shortlist(listOf(1, 2, 3), 2, 2))
        assertEquals(listOf(3, 1), shortlist(listOf(1, 2, 3), 3, 2))
    }
}
