package app.kiiro.screens.rules

import app.kiiro.data.model.Cap
import app.kiiro.data.model.Rule
import app.kiiro.data.model.SpendTarget
import app.kiiro.data.repository.Book
import app.kiiro.design.formatAmount
import app.kiiro.design.weekdays
import app.kiiro.domain.CapBasis
import app.kiiro.domain.Region
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.RewardUnit

val periodNames = mapOf(RewardPeriod.Month to "每月", RewardPeriod.Statement to "每期帳單", RewardPeriod.Campaign to "活動期間")
val unitNames = mapOf(RewardUnit.Cash to "元", RewardUnit.Point to "點", RewardUnit.Mile to "哩")

private const val NAME_LIMIT = 6

private fun listNames(names: List<String>) =
    if (names.size > NAME_LIMIT) "${names.take(NAME_LIMIT).joinToString("、")} 等 ${names.size} 個" else names.joinToString("、")

fun describeCap(cap: Cap, unit: RewardUnit): String {
    val period = periodNames.getValue(cap.period)
    val limit = formatAmount(cap.limit)
    return if (cap.basis == CapBasis.Spend) "${period}前 $limit 元消費" else "${period}最多 $limit ${unitNames.getValue(unit)}"
}

fun describeTarget(target: SpendTarget): String {
    val goals = listOfNotNull(
        target.amount.takeIf { it > 0 }?.let { "${formatAmount(it)} 元" },
        target.count?.let { "$it 筆" },
    ).joinToString("、")
    return listOfNotNull(
        "${periodNames.getValue(target.period)}刷滿 $goals",
        target.minPurchase?.let { "每筆滿 ${formatAmount(it)} 元才算" },
        "只算符合條件的消費".takeIf { target.scope == "rule" },
    ).joinToString(",")
}

enum class RulePart(val addLabel: String? = null) {
    Region("國內或海外"),
    Place,
    Tool,
    Weekdays("限定星期"),
    Plan("切換方案"),
    Minimum("單筆門檻"),
    Target("累積金額或筆數"),
    Exclude("排除項目"),
    Dates("活動期間"),
    Requirement("登錄等條件"),
    Cap,
    Stack,
}

fun describeParts(rule: Rule, book: Book): Map<RulePart, String> {
    val match = rule.match
    val categories = { ids: List<String> -> book.categories.filter { it.id in ids }.map { it.name } }
    val channels = { ids: List<String> -> book.channels.filter { it.id in ids }.map { it.name } }
    val tools = { ids: List<String> -> book.tools.filter { it.id in ids }.map { it.name } }
    val place = categories(match.categoryIds) + channels(match.channelIds)
    val excluded = channels(match.excludedChannelIds) + categories(match.excludedCategoryIds) + tools(match.excludedPaymentToolIds)
    return buildMap {
        match.region?.let { put(RulePart.Region, if (it == Region.Overseas) "海外消費" else "國內消費") }
        if (place.isNotEmpty()) put(RulePart.Place, listNames(place))
        tools(match.paymentToolIds).takeIf { it.isNotEmpty() }?.let { put(RulePart.Tool, it.joinToString("、")) }
        if (match.weekdays.isNotEmpty()) put(RulePart.Weekdays, "每週${match.weekdays.joinToString("、") { weekdays[it] }}")
        rule.planId?.let { put(RulePart.Plan, "切換到「$it」") }
        rule.minAmount?.takeIf { it > 0 }?.let { put(RulePart.Minimum, "單筆滿 ${formatAmount(it)} 元") }
        rule.spendTarget?.let { put(RulePart.Target, describeTarget(it)) }
        if (excluded.isNotEmpty()) put(RulePart.Exclude, "不含${listNames(excluded)}")
        if (rule.startDate != null || rule.endDate != null) {
            put(RulePart.Dates, "${rule.startDate ?: "即日起"} 至 ${rule.endDate ?: "無期限"}")
        }
        rule.requirement?.let { put(RulePart.Requirement, "${periodNames.getValue(it.period)}達成登錄等條件") }
    }
}

private val summaryParts = RulePart.entries - setOf(RulePart.Requirement, RulePart.Cap, RulePart.Stack)
private val fallbacks = mapOf(RulePart.Place to "所有通路", RulePart.Tool to "所有付款方式")

fun describeRule(rule: Rule, book: Book): String {
    val parts = describeParts(rule, book)
    return summaryParts.mapNotNull { parts[it] ?: fallbacks[it] }.joinToString(" · ")
}
