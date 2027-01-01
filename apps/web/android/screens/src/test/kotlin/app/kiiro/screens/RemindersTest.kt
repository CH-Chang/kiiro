package app.kiiro.screens

import app.kiiro.data.model.Requirement
import app.kiiro.data.model.Rule
import app.kiiro.domain.RewardPeriod
import app.kiiro.screens.registration.upcomingReminders
import org.junit.Assert.assertEquals
import org.junit.Test

class RemindersTest {
    private val december = Requirement(RewardPeriod.Month, listOf("2026-12"))
    private val campaign = Requirement(RewardPeriod.Campaign, emptyList())

    private fun cardWith(rule: Rule) = card(rules = listOf(rule)).copy(statementDay = 10)

    private fun dates(rule: Rule, today: String = "2026-12-25") = upcomingReminders(listOf(cardWith(rule)), today).map { it.date }

    @Test
    fun remindsAtTheStartAndNearTheEndOfEachPeriod() {
        val monthly = rule().copy(requirement = december)
        assertEquals(listOf("2027-01-01", "2027-01-28", "2027-02-01", "2027-02-25"), dates(monthly))
        assertEquals(listOf("2027-01-01", "2027-01-12"), dates(monthly.copy(endDate = "2027-01-15")))
        val statement = rule().copy(requirement = Requirement(RewardPeriod.Statement, emptyList()))
        assertEquals(listOf("2027-01-07", "2027-01-11"), dates(statement).take(2))
    }

    @Test
    fun keepsTheReminderOfToday() {
        val monthly = rule().copy(requirement = Requirement(RewardPeriod.Month, emptyList()))
        assertEquals("2027-01-01", dates(monthly, "2027-01-01").first())
    }

    @Test
    fun remindsOnceAboutTheStartAndEndOfACampaign() {
        val rule = rule().copy(requirement = campaign)
        assertEquals(listOf("2027-01-05", "2027-03-28"), dates(rule.copy(startDate = "2027-01-05", endDate = "2027-03-31")))
        assertEquals(listOf("2026-12-25"), dates(rule))
        assertEquals(emptyList<String>(), dates(rule.copy(requirement = campaign.copy(metIn = listOf("campaign")), endDate = "2027-03-31")))
    }

    @Test
    fun combinesTheActivitiesOfOneDay() {
        val first = cardWith(rule().copy(requirement = december))
        val reminder = upcomingReminders(listOf(first, first.copy(id = "other", name = "另一張卡")), "2026-12-25").first()
        assertEquals("2 個活動可以登錄了", reminder.title)
        assertEquals("測試卡 網購加碼、另一張卡 網購加碼", reminder.body)
    }
}
