@file:OptIn(ExperimentalJsExport::class)
@file:Suppress("NON_EXPORTABLE_TYPE")

package app.kiiro.domain.js

import app.kiiro.domain.*
import kotlin.js.Date

private fun DateRange.toJs() = jsObject<JsDateRange> {
    from = this@toJs.from
    to = this@toJs.to
}

@JsExport
val habitWindow = HABIT_WINDOW_DAYS

@JsExport
fun parseIsoDate(date: String) = app.kiiro.domain.parseIsoDate(date).let {
    jsObject<JsDateParts> {
        year = it.year
        month = it.month
        day = it.day
    }
}

@JsExport
fun monthKey(date: String) = app.kiiro.domain.monthKey(date)

@JsExport
fun statementKey(date: String, statementDay: Int) = app.kiiro.domain.statementKey(date, statementDay)

@JsExport
fun weekdayOf(date: String) = app.kiiro.domain.weekdayOf(date)

@JsExport
fun addDays(date: String, days: Int) = app.kiiro.domain.addDays(date, days)

@JsExport
fun daysBetween(from: String, to: String) = app.kiiro.domain.daysBetween(from, to)

@JsExport
fun lastDayOfMonth(year: Int, month: Int) = app.kiiro.domain.lastDayOfMonth(year, month)

@JsExport
fun periodKey(date: String, statementDay: Int?) = app.kiiro.domain.periodKey(date, statementDay)

@JsExport
fun periodRange(key: String, statementDay: Int?) = app.kiiro.domain.periodRange(key, statementDay).toJs()

@JsExport
fun todayInTaipei(now: Date = Date()) = app.kiiro.domain.todayInTaipei(now.toInstant())

@JsExport
fun expiryStatus(expiry: String, today: String) = app.kiiro.domain.expiryStatus(expiry, today).let {
    jsObject<JsExpiryStatus> {
        validThrough = it.validThrough
        daysLeft = it.daysLeft
        level = keyOf(it.level)
    }
}

@JsExport
fun closingOf(key: String, ledger: JsSchedule): String? = ledger.toDomain().closingOf(key) ?: undefined

@JsExport
fun previousLedgerPeriod(key: String, ledger: JsSchedule) = ledger.toDomain().previousPeriod(key)

@JsExport
fun ledgerPeriodRange(key: String, ledger: JsSchedule) = ledger.toDomain().rangeOf(key).toJs()

@JsExport
fun ledgerPeriodOf(date: String, ledger: JsSchedule) = ledger.toDomain().periodOf(date)

@JsExport
fun withSubcategories(ids: Array<String>, categories: Array<JsCategory>) =
    withSubcategories(ids.asList(), categories.map { CategoryLink(it.id, it.parentId) }).toTypedArray()

@JsExport
fun sourcesOf(tool: JsPaymentTool) = sourcesOf(tool.id, tool.needsCard).map(::keyOf).toTypedArray()

@JsExport
fun suggestPurchases(history: Array<JsRecordedPurchase>, now: Date) =
    suggestPurchases(history.map { it.toDomain() }, now.toInstant()).map { it.toJs() }.toTypedArray()

@JsExport
fun createRewardUsage(): Any = RewardUsage()

@JsExport
fun trackSpend(usage: RewardUsage, card: JsCard, purchase: JsPurchase, sign: Int = 1) =
    usage.trackSpend(card.toDomain(), purchase.toDomain(), sign)

@JsExport
fun trackRewards(usage: RewardUsage, lines: Array<JsLine>) = usage.trackRewards(lines.map { it.toDomain() })

@JsExport
fun capUsageOn(usage: RewardUsage, cap: JsCap, card: JsCard, date: String) =
    usage.capUsageOn(cap.toDomain(), card.toDomain(), date)

@JsExport
fun targetProgressOn(usage: RewardUsage, rule: JsRule, card: JsCard, date: String): JsTargetProgress {
    val target = requireNotNull(rule.spendTarget) { "Rule has no spend target: ${rule.id}" }.toDomain()
    val progress = usage.targetProgressOn(rule.toDomain(), target, card.toDomain(), date)
    return jsObject {
        amount = progress.amount
        count = progress.count
    }
}

@JsExport
fun calculateRewards(card: JsCard, purchase: JsPurchase, usage: RewardUsage = RewardUsage()) =
    card.toDomain().calculateRewards(purchase.toDomain(), usage).map { it.toJs() }.toTypedArray()

@JsExport
fun activePlan(card: JsCard, date: String): String? = card.toDomain().activePlan(date) ?: undefined

@JsExport
fun rewardPeriodKey(period: String, statementDay: Int, date: String) = rewardPeriodKey(periodOf(period), statementDay, date)

@JsExport
fun postingDate(card: JsPosting, purchase: JsPosted) = postingDate(card.postingDays ?: 0, purchase.date, purchase.postedOn)

@JsExport
fun isRequirementMet(rule: JsRule, statementDay: Int, date: String) =
    rule.requirement?.toDomain()?.isMet(statementDay, date) ?: true

@JsExport
fun isRuleActive(rule: JsRule, card: JsCard, date: String) = card.toDomain().isRuleActive(rule.toDomain(), date)

@JsExport
fun rulesForChannel(card: JsCard, channel: JsChannel, date: String): Array<JsRule> {
    val originals = card.rules.associateBy { it.id }
    return card.toDomain().rulesForChannel(channel.id, channel.categoryId, date)
        .map { originals.getValue(it.id) }
        .toTypedArray()
}
