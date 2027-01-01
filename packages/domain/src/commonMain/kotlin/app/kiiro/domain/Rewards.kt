package app.kiiro.domain

import kotlin.math.floor

enum class RewardPeriod { Statement, Month, Campaign }

enum class RewardUnit { Cash, Point, Mile }

enum class Region { Domestic, Overseas }

enum class Rounding(val roundsUp: Boolean, val wholeStatement: Boolean) {
    Round(true, false),
    Floor(false, false),
    RoundStatement(true, true),
    FloorStatement(false, true),
}

enum class PlanPolicy { Daily, MonthEnd }

enum class CapBasis { Reward, Spend }

data class RewardMatcher(
    val channelIds: List<String> = emptyList(),
    val categoryIds: List<String> = emptyList(),
    val paymentToolIds: List<String> = emptyList(),
    val excludedChannelIds: List<String> = emptyList(),
    val excludedCategoryIds: List<String> = emptyList(),
    val excludedPaymentToolIds: List<String> = emptyList(),
    val weekdays: List<Int> = emptyList(),
    val region: Region? = null,
)

data class SpendTarget(
    val amount: Double,
    val period: RewardPeriod,
    val count: Int = 0,
    val minPurchase: Double = 0.0,
    val matchingOnly: Boolean = false,
)

data class Requirement(val period: RewardPeriod, val metIn: List<String>, val url: String? = null) {
    fun isMet(statementDay: Int, date: IsoDate) = rewardPeriodKey(period, statementDay, date) in metIn
}

data class RewardRule(
    val id: String,
    val name: String,
    val rate: Double,
    val unit: RewardUnit,
    val unitValue: Double,
    val stackGroup: String,
    val match: RewardMatcher = RewardMatcher(),
    val capId: String? = null,
    val planId: String? = null,
    val minAmount: Double = 0.0,
    val spendTarget: SpendTarget? = null,
    val requirement: Requirement? = null,
    val startDate: IsoDate? = null,
    val endDate: IsoDate? = null,
) {
    val worthRate get() = rate * unitValue
}

data class RewardCap(val id: String, val limit: Double, val basis: CapBasis, val period: RewardPeriod)

data class PlanSwitch(val planId: String, val from: IsoDate)

data class RewardCard(
    val statementDay: Int,
    val postingDays: Int = 0,
    val rounding: Rounding,
    val planPolicy: PlanPolicy,
    val planSwitches: List<PlanSwitch> = emptyList(),
    val rules: List<RewardRule> = emptyList(),
    val caps: List<RewardCap> = emptyList(),
)

data class Purchase(
    val amount: Double,
    val date: IsoDate,
    val paymentToolId: String,
    val overseas: Boolean,
    val postedOn: IsoDate? = null,
    val channelId: String? = null,
    val categoryId: String? = null,
)

data class CapUse(val capId: String, val period: String, val used: Double)

data class StatementShare(val statement: String, val exact: Double)

data class RewardLine(
    val ruleId: String,
    val unit: RewardUnit,
    val units: Double,
    val amount: Double,
    val share: StatementShare? = null,
    val cap: CapUse? = null,
)

data class TargetProgress(val amount: Double, val count: Int)

private fun halfUp(value: Double): Double {
    val whole = floor(value)
    return if (value - whole >= 0.5) whole + 1 else whole
}

private fun toCents(value: Double) = halfUp(value * 100) / 100

private fun toPrecise(value: Double) = halfUp(value * 10_000) / 10_000

class RewardUsage {
    private val totals = mutableMapOf<String, Double>()

    private fun add(key: String, value: Double) {
        totals[key] = read(key) + value
    }

    private fun read(key: String) = totals[key] ?: 0.0

    private fun capKey(capId: String, period: String) = "cap:$capId:$period"
    private fun exactKey(ruleId: String, statement: String) = "exact:$ruleId:$statement"
    private fun amountKey(ruleId: String, period: String) = "amount:$ruleId:$period"
    private fun countKey(ruleId: String, period: String) = "count:$ruleId:$period"

    internal fun exactOf(ruleId: String, statement: String) = read(exactKey(ruleId, statement))

    fun trackSpend(card: RewardCard, purchase: Purchase, sign: Int = 1) {
        for (rule in card.rules) {
            val target = rule.spendTarget ?: continue
            if (!card.countsToward(rule, target, purchase)) continue
            val period = card.periodKeyOf(target.period, card.dateFor(target.period, purchase))
            add(amountKey(rule.id, period), sign * purchase.amount)
            add(countKey(rule.id, period), sign.toDouble())
        }
    }

    fun trackRewards(lines: List<RewardLine>) {
        for (line in lines) {
            line.cap?.let { add(capKey(it.capId, it.period), it.used) }
            line.share?.let { add(exactKey(line.ruleId, it.statement), it.exact) }
        }
    }

    fun capUsageOn(cap: RewardCap, card: RewardCard, date: IsoDate) =
        read(capKey(cap.id, card.periodKeyOf(cap.period, date)))

    fun targetProgressOn(rule: RewardRule, target: SpendTarget, card: RewardCard, date: IsoDate): TargetProgress {
        val period = card.periodKeyOf(target.period, date)
        return TargetProgress(toCents(read(amountKey(rule.id, period))), read(countKey(rule.id, period)).toInt())
    }
}

fun rewardPeriodKey(period: RewardPeriod, statementDay: Int, date: IsoDate) = when (period) {
    RewardPeriod.Campaign -> "campaign"
    RewardPeriod.Month -> monthKey(date)
    RewardPeriod.Statement -> statementKey(date, statementDay)
}

private fun RewardCard.periodKeyOf(period: RewardPeriod, date: IsoDate) = rewardPeriodKey(period, statementDay, date)

fun postingDate(postingDays: Int, date: IsoDate, postedOn: IsoDate?) =
    postedOn ?: if (postingDays == 0) date else addDays(date, postingDays)

private fun RewardCard.dateFor(period: RewardPeriod, purchase: Purchase) =
    if (period == RewardPeriod.Statement) postingDate(postingDays, purchase.date, purchase.postedOn) else purchase.date

fun RewardCard.activePlan(date: IsoDate): String? {
    val month = monthKey(date)
    var active: PlanSwitch? = null
    for (change in planSwitches) {
        val applies = if (planPolicy == PlanPolicy.Daily) change.from <= date else monthKey(change.from) <= month
        if (applies && (active == null || change.from >= active.from)) active = change
    }
    return active?.planId
}

fun RewardRule.isRequirementMet(statementDay: Int, date: IsoDate) =
    requirement == null || requirement.isMet(statementDay, date)

private fun RewardRule.isInSeason(date: IsoDate) =
    (startDate == null || date >= startDate) && (endDate == null || date <= endDate)

private fun RewardCard.isRunning(rule: RewardRule, date: IsoDate) =
    rule.isRequirementMet(statementDay, date) && rule.isInSeason(date)

private fun RewardCard.hasPlanFor(rule: RewardRule, date: IsoDate) = rule.planId == null || rule.planId == activePlan(date)

fun RewardCard.isRuleActive(rule: RewardRule, date: IsoDate) = isRunning(rule, date) && hasPlanFor(rule, date)

private fun RewardMatcher.acceptsPlace(channelId: String?, categoryId: String?) = when {
    channelId in excludedChannelIds || categoryId in excludedCategoryIds -> false
    channelIds.isEmpty() && categoryIds.isEmpty() -> true
    else -> channelId in channelIds || categoryId in categoryIds
}

private fun RewardMatcher.accepts(purchase: Purchase) =
    (region == null || (region == Region.Overseas) == purchase.overseas) &&
        (weekdays.isEmpty() || weekdayOf(purchase.date) in weekdays) &&
        (paymentToolIds.isEmpty() || purchase.paymentToolId in paymentToolIds) &&
        purchase.paymentToolId !in excludedPaymentToolIds &&
        acceptsPlace(purchase.channelId, purchase.categoryId)

fun RewardCard.rulesForChannel(channelId: String, categoryId: String, date: IsoDate) = rules
    .filter { isRunning(it, date) && it.match.acceptsPlace(channelId, categoryId) }
    .sortedByDescending { it.worthRate }

private fun RewardCard.countsToward(rule: RewardRule, target: SpendTarget, purchase: Purchase): Boolean {
    if (purchase.amount < target.minPurchase) return false
    val followsSeason = target.period == RewardPeriod.Campaign || target.matchingOnly
    if (followsSeason && !rule.isInSeason(purchase.date)) return false
    if (!target.matchingOnly) return true
    return purchase.amount >= rule.minAmount && hasPlanFor(rule, purchase.date) && rule.match.accepts(purchase)
}

fun RewardCard.calculateRewards(purchase: Purchase, usage: RewardUsage = RewardUsage()): List<RewardLine> {
    require(purchase.amount.isFinite() && purchase.amount > 0) { "Amount must be positive" }
    return RewardCalculation(this, purchase, usage).lines()
}

private class RewardCalculation(
    private val card: RewardCard,
    private val purchase: Purchase,
    private val usage: RewardUsage,
) {
    private val amount = purchase.amount
    private val planId = card.activePlan(purchase.date)
    private val used = mutableMapOf<String, Double>()
    private val statement = if (card.rounding.wholeStatement) {
        card.periodKeyOf(RewardPeriod.Statement, card.dateFor(RewardPeriod.Statement, purchase))
    } else {
        null
    }

    fun lines(): List<RewardLine> = card.rules.filter(::qualifies).groupBy { it.stackGroup }.values.mapNotNull(::best)

    private fun best(rules: List<RewardRule>): RewardLine? {
        var line = evaluate(rules.first())
        var worth = worthOf(rules.first(), line)
        for (rule in rules.drop(1)) {
            val candidate = evaluate(rule)
            val value = worthOf(rule, candidate)
            if (value > worth) {
                line = candidate
                worth = value
            }
        }
        if (worth <= 0) return null
        line.cap?.let { used[it.capId] = takenFrom(it.capId) + it.used }
        return line
    }

    private fun worthOf(rule: RewardRule, line: RewardLine) = (line.share?.exact ?: line.units) * rule.unitValue

    private fun takenFrom(capId: String) = used[capId] ?: 0.0

    private fun qualifies(rule: RewardRule) =
        rule.isInSeason(purchase.date) &&
            (rule.requirement == null || rule.isRequirementMet(card.statementDay, card.dateFor(rule.requirement.period, purchase))) &&
            (rule.planId == null || rule.planId == planId) &&
            amount >= rule.minAmount &&
            rule.match.accepts(purchase) &&
            reachesTarget(rule)

    private fun reachesTarget(rule: RewardRule): Boolean {
        val target = rule.spendTarget ?: return true
        val progress = usage.targetProgressOn(rule, target, card, card.dateFor(target.period, purchase))
        val counts = card.countsToward(rule, target, purchase)
        return progress.amount + (if (counts) amount else 0.0) >= target.amount &&
            progress.count + (if (counts) 1 else 0) >= target.count
    }

    private fun roundUnits(units: Double) =
        if (card.rounding.roundsUp) halfUp(toPrecise(units)) else floor(toPrecise(units))

    private fun earn(rule: RewardRule, spend: Double): Double {
        val units = spend * rule.rate / 100
        return if (statement == null) roundUnits(units) else toPrecise(units)
    }

    private fun lineOf(rule: RewardRule, earned: Double, cap: CapUse? = null): RewardLine {
        if (statement == null) return RewardLine(rule.id, rule.unit, earned, toCents(earned * rule.unitValue), cap = cap)
        val before = usage.exactOf(rule.id, statement)
        val units = roundUnits(before + earned) - roundUnits(before)
        return RewardLine(rule.id, rule.unit, units, toCents(units * rule.unitValue), StatementShare(statement, earned), cap)
    }

    private fun evaluate(rule: RewardRule): RewardLine {
        if (rule.capId == null) return lineOf(rule, earn(rule, amount))
        val cap = checkNotNull(card.caps.find { it.id == rule.capId }) { "Unknown reward cap: ${rule.capId}" }
        val date = card.dateFor(cap.period, purchase)
        val left = maxOf(0.0, cap.limit - usage.capUsageOn(cap, card, date))
        val taken = takenFrom(cap.id)
        val period = card.periodKeyOf(cap.period, date)
        if (cap.basis == CapBasis.Spend) {
            val eligible = minOf(amount, left)
            return lineOf(rule, earn(rule, eligible), CapUse(cap.id, period, toCents(maxOf(0.0, eligible - taken))))
        }
        val earned = minOf(earn(rule, amount), maxOf(0.0, toPrecise(left - taken)))
        return lineOf(rule, earned, CapUse(cap.id, period, earned))
    }
}
