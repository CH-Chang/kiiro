package app.kiiro.screens

import app.kiiro.data.model.Cap
import app.kiiro.data.model.Matcher
import app.kiiro.data.model.PlanSwitch
import app.kiiro.data.model.Requirement
import app.kiiro.design.formatExact
import app.kiiro.domain.CapBasis
import app.kiiro.domain.Region
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.RewardUnit
import app.kiiro.screens.registration.pendingRegistrations
import app.kiiro.screens.registration.requirementStart
import app.kiiro.screens.rules.RuleDraft
import app.kiiro.screens.rules.describeCap
import app.kiiro.screens.rules.describeRule
import app.kiiro.screens.rules.earliestChangedStart
import app.kiiro.screens.rules.paintPlan
import app.kiiro.screens.rules.planOn
import app.kiiro.screens.rules.setMonthPlan
import app.kiiro.screens.rules.startPlan
import app.kiiro.screens.rules.withRequirement
import app.kiiro.screens.rules.withRule
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RulesTest {
    private val cap = Cap("cap", 200.0, CapBasis.Reward, RewardPeriod.Month)

    @Test
    fun describesRules() {
        val matcher = Matcher(channelIds = listOf("pxmart"), paymentToolIds = listOf("line-pay"), weekdays = listOf(5), region = Region.Domestic)
        assertEquals("國內消費 · 全聯 · LINE Pay · 每週五", describeRule(rule(match = matcher), book()))
        assertEquals("所有通路 · 所有付款方式", describeRule(rule(), book()))
        assertEquals("每月最多 200 點", describeCap(cap, RewardUnit.Point))
    }

    @Test
    fun keepsExactNumbers() {
        val saved = rule(rate = 0.125).copy(unitValue = 0.3333)
        val draft = RuleDraft(card(rules = listOf(saved)).toInput(), saved)
        assertEquals(saved, draft.result)
        assertEquals("0.125", draft.rate)
        assertEquals("10", formatExact(10.0))
        assertEquals("0", formatExact(0.0))
    }

    @Test
    fun checksRegistrationAddresses() {
        val draft = RuleDraft(card().toInput(), rule())
        assertTrue(draft.isValid)
        draft.update { it.copy(requirement = Requirement(RewardPeriod.Month, emptyList(), "example.com")) }
        assertFalse(draft.isValid)
        draft.update { it.copy(requirement = Requirement(RewardPeriod.Month, emptyList(), "https://example.com")) }
        assertTrue(draft.isValid)
    }

    @Test
    fun paintsPlansWithoutChangingTheRest() {
        val switches = startPlan(emptyList(), "A", "2027-01-01")
        val painted = paintPlan(switches, "B", "2027-01-05", "2027-01-10")
        assertEquals(listOf(PlanSwitch("A", "2027-01-01"), PlanSwitch("B", "2027-01-05"), PlanSwitch("A", "2027-01-11")), painted)
        assertEquals("B", planOn(painted, "2027-01-10"))
        assertEquals(listOf(PlanSwitch("C", "2027-01-01")), setMonthPlan(painted, "C", "2027-01"))
    }

    @Test
    fun dropsUnusedCapsWithTheirRules() {
        val limited = card().toInput().withRule(rule(), "rule", cap)
        assertEquals(listOf(cap), limited.caps)
        assertEquals("cap", limited.rules.single().capId)
        assertTrue(limited.withRule(null, "rule").caps.isEmpty())
    }

    @Test
    fun findsWhereChangesStart() {
        val before = card(rules = listOf(rule().copy(startDate = "2027-01-01")))
        assertEquals("2026-12-01", earliestChangedStart(before, card(rules = listOf(rule().copy(startDate = "2026-12-01")))))
        assertEquals(null, earliestChangedStart(before, before))
    }

    @Test
    fun savesDraftsOnlyWhenComplete() {
        val draft = RuleDraft(card().toInput(), null)
        assertFalse(draft.isValid)
        draft.update { it.copy(name = "新活動") }
        draft.rate = "5"
        assertTrue(draft.isValid)
        assertEquals(50.0, draft.samples[1].units, 0.0)
        draft.selectCap("new")
        assertFalse(draft.isValid)
        draft.cap = draft.cap?.copy(limit = 30.0)
        assertEquals(30.0, draft.samples[1].units, 0.0)
        assertEquals(2, draft.toCard().rules.size)
    }

    @Test
    fun listsRegistrationsUntilConfirmed() {
        val monthly = rule().copy(requirement = Requirement(RewardPeriod.Month, emptyList()), endDate = "2027-01-20")
        val pending = pendingRegistrations(listOf(card(rules = listOf(monthly))), TODAY).single()
        assertEquals("2027-01-20", pending.until)
        assertEquals("2027-01-01", requirementStart(pending.card, pending.rule, TODAY))
        val confirmed = monthly.withRequirement(met = true, statementDay = 7, today = TODAY)
        assertTrue(pendingRegistrations(listOf(card(rules = listOf(confirmed))), TODAY).isEmpty())
    }
}
