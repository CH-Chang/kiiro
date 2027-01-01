package app.kiiro.domain

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class RewardsTest {
    private fun rule(id: String, rate: Double, group: String = "bonus") =
        RewardRule(id, id, rate, RewardUnit.Cash, 1.0, group)

    private fun card(rules: List<RewardRule>, caps: List<RewardCap> = emptyList(), rounding: Rounding = Rounding.Floor) =
        RewardCard(statementDay = 10, rounding = rounding, planPolicy = PlanPolicy.Daily, rules = rules, caps = caps)

    private val purchase = Purchase(1_000.0, "2026-10-05", "line-pay", false, channelId = "store", categoryId = "shopping")

    private fun List<RewardLine>.total() = sumOf { it.amount }

    @Test
    fun stacksGroupsAndKeepsTheBestRuleInEach() {
        val target = card(listOf(rule("base", 1.0, "base"), rule("low", 2.0), rule("high", 3.0)))
        assertEquals(listOf("base", "high"), target.calculateRewards(purchase).map { it.ruleId })
        assertEquals(40.0, target.calculateRewards(purchase).total())
    }

    @Test
    fun stopsAtTheCap() {
        val target = card(
            rules = listOf(rule("bonus", 10.0).copy(capId = "cap")),
            caps = listOf(RewardCap("cap", 150.0, CapBasis.Reward, RewardPeriod.Month)),
        )
        val usage = RewardUsage()
        val earned = List(3) { target.calculateRewards(purchase, usage).also(usage::trackRewards).total() }
        assertEquals(listOf(100.0, 50.0, 0.0), earned)
    }

    @Test
    fun paysOnceTheSpendTargetIsReached() {
        val target = card(listOf(rule("target", 5.0).copy(spendTarget = SpendTarget(2_000.0, RewardPeriod.Month))))
        val usage = RewardUsage()
        assertEquals(0.0, target.calculateRewards(purchase, usage).total())
        usage.trackSpend(target, purchase)
        assertEquals(50.0, target.calculateRewards(purchase, usage).total())
    }

    @Test
    fun roundsTheWholeStatement() {
        val target = card(listOf(rule("base", 1.0)), rounding = Rounding.FloorStatement)
        val usage = RewardUsage()
        val small = purchase.copy(amount = 50.0)
        val earned = List(4) { target.calculateRewards(small, usage).also(usage::trackRewards).total() }
        assertEquals(listOf(0.0, 1.0, 0.0, 1.0), earned)
    }

    @Test
    fun excludesPlacesAndMatchesSubcategories() {
        val match = RewardMatcher(categoryIds = listOf("dining"), excludedChannelIds = listOf("blocked"))
        val target = card(listOf(rule("dining", 3.0).copy(match = match)))
            .includeSubcategories(listOf(CategoryLink("drinks", "dining")))
        assertEquals(30.0, target.calculateRewards(purchase.copy(categoryId = "drinks")).total())
        assertEquals(0.0, target.calculateRewards(purchase.copy(channelId = "blocked", categoryId = "dining")).total())
    }

    @Test
    fun rejectsAmountsThatAreNotPositive() {
        assertFailsWith<IllegalArgumentException> { card(emptyList()).calculateRewards(purchase.copy(amount = 0.0)) }
    }
}
