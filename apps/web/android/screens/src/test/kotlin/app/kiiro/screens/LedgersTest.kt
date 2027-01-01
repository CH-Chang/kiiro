package app.kiiro.screens

import app.kiiro.data.KiiroException
import app.kiiro.domain.LedgerSchedule
import app.kiiro.screens.ledgers.inviteLink
import app.kiiro.screens.ledgers.readInvite
import app.kiiro.screens.ledgers.recentPeriods
import app.kiiro.screens.ledgers.toCsv
import app.kiiro.screens.ledgers.totalBy
import app.kiiro.screens.ledgers.bankOf
import app.kiiro.screens.ledgers.totalByCategory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

private const val SERVER = "https://ledger.example.com"

class LedgersTest {
    private val entries = listOf(entry("1", 100.0, "food"), entry("2", 300.0, "drink"), entry("3", 50.0, label = null))

    @Test
    fun groupsSubcategoriesUnderTheirParent() {
        val totals = totalByCategory(entries, categories)
        assertEquals(listOf("餐飲" to 400.0, "未分類" to 50.0), totals.map { it.group.name to it.amount })
        assertEquals("飲料 $300", totals.first().detail)
    }

    @Test
    fun totalsByBank() {
        assertEquals(listOf("台新" to 400.0, "未指定卡片或帳戶" to 50.0), totalBy(entries, ::bankOf).map { it.group.name to it.amount })
    }

    @Test
    fun exportsSpreadsheetSafeText() {
        val csv = toCsv(listOf(entry("1", 120.5, channel = "=SUM(\"A1\")")))
        assertTrue(csv.startsWith("\"日期\",\"通路\""))
        assertTrue(csv.contains("\"'=SUM(\"\"A1\"\")\""))
        assertTrue(csv.contains("\"120.5\",\"0\""))
    }

    @Test
    fun listsPeriodsFromTheCurrentOne() {
        val periods = LedgerSchedule(7, emptyList()).recentPeriods(TODAY)
        assertEquals(24, periods.size)
        assertEquals(listOf("2027-02-07", "2027-01-07"), periods.take(2))
    }

    @Test
    fun readsInvitesFromThisServerOnly() {
        assertEquals("ABC123", readInvite(inviteLink(SERVER, "ABC123"), SERVER))
        assertEquals("ABC123", readInvite(" abc123 ", SERVER))
        for (text in listOf("https://other.example.com/ledgers?invite=ABC", "$SERVER/ledgers", "不是邀請碼")) {
            assertThrows(KiiroException::class.java) { readInvite(text, SERVER) }
        }
    }
}
