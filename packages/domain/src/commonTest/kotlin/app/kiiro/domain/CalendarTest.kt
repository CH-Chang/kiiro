package app.kiiro.domain

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.time.Instant

class CalendarTest {
    @Test
    fun movesAcrossMonthsAndLeapYears() {
        assertEquals("2024-02-29", addDays("2024-02-28", 1))
        assertEquals("2025-12-31", addDays("2026-01-01", -1))
        assertEquals(366, daysBetween("2024-01-01", "2025-01-01"))
        assertEquals(5, weekdayOf("2027-01-01"))
    }

    @Test
    fun rejectsInvalidDates() {
        for (date in listOf("2026-02-30", "2026-13-01", "2026-1-1", "")) {
            assertFailsWith<IllegalArgumentException> { parseIsoDate(date) }
        }
    }

    @Test
    fun closesStatementsOnTheLastDayOfShortMonths() {
        assertEquals("2026-02-28", statementKey("2026-02-10", 31))
        assertEquals("2027-01-07", statementKey("2026-12-08", 7))
        assertEquals(DateRange("2026-02-08", "2026-03-07"), periodRange("2026-03-07", 7))
        assertEquals(DateRange("2026-02-01", "2026-02-28"), periodRange("2026-02", null))
    }

    @Test
    fun readsTheDateInTaipei() {
        assertEquals("2026-10-06", todayInTaipei(Instant.parse("2026-10-05T16:00:00Z")))
        assertEquals("2026-10-05", todayInTaipei(Instant.parse("2026-10-05T15:59:59Z")))
    }

    @Test
    fun startsTheNextPeriodAfterAnEarlyClosing() {
        val ledger = LedgerSchedule(statementDay = 10, closings = listOf("2026-10-08"))
        assertEquals("2026-11-10", ledger.periodOf("2026-10-09"))
        assertEquals(DateRange("2026-10-09", "2026-11-10"), ledger.rangeOf("2026-11-10"))
    }

    @Test
    fun gradesCardExpiry() {
        assertEquals(ExpiryStatus("2026-02-28", 7, ExpiryLevel.Urgent), expiryStatus("02/26", "2026-02-21"))
        assertFailsWith<IllegalArgumentException> { expiryStatus("13/26", "2026-01-01") }
    }
}
