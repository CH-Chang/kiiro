package app.kiiro.domain.js

import app.kiiro.domain.*
import kotlin.js.Date
import kotlin.time.Instant

internal fun keyOf(value: Enum<*>) = buildString {
    for ((index, char) in value.name.withIndex()) {
        if (index > 0 && char in 'A'..'Z') append('-')
        append(char.lowercaseChar())
    }
}

private val periods = RewardPeriod.entries.associateBy(::keyOf)
private val rewardUnits = RewardUnit.entries.associateBy(::keyOf)
private val unitKeys = rewardUnits.entries.associate { it.value to it.key }
private val regions = Region.entries.associateBy(::keyOf)
private val roundings = Rounding.entries.associateBy(::keyOf)
private val planPolicies = PlanPolicy.entries.associateBy(::keyOf)
private val capBases = CapBasis.entries.associateBy(::keyOf)

internal fun <T : Any> jsObject(build: T.() -> Unit): T = js("({})").unsafeCast<T>().apply(build)

internal fun Date.toInstant() = Instant.fromEpochMilliseconds(getTime().toLong())

internal fun periodOf(key: String) = periods.getValue(key)

private fun <T> Array<T>?.orEmptyList() = this?.asList() ?: emptyList()

private fun JsMatcher.toDomain() = RewardMatcher(
    channelIds = channelIds.orEmptyList(),
    categoryIds = categoryIds.orEmptyList(),
    paymentToolIds = paymentToolIds.orEmptyList(),
    excludedChannelIds = excludedChannelIds.orEmptyList(),
    excludedCategoryIds = excludedCategoryIds.orEmptyList(),
    excludedPaymentToolIds = excludedPaymentToolIds.orEmptyList(),
    weekdays = weekdays.orEmptyList(),
    region = region?.let(regions::getValue),
)

internal fun JsSpendTarget.toDomain() = SpendTarget(
    amount = amount ?: 0.0,
    period = periodOf(period),
    count = count ?: 0,
    minPurchase = minPurchase ?: 0.0,
    matchingOnly = scope == "rule",
)

internal fun JsRequirement.toDomain() = Requirement(periodOf(period), metIn.asList(), url)

internal fun JsRule.toDomain() = RewardRule(
    id = id,
    name = name,
    rate = rate,
    unit = rewardUnits.getValue(unit),
    unitValue = unitValue,
    stackGroup = stackGroup,
    match = match.toDomain(),
    capId = capId?.ifEmpty { null },
    planId = planId?.ifEmpty { null },
    minAmount = minAmount ?: 0.0,
    spendTarget = spendTarget?.toDomain(),
    requirement = requirement?.toDomain(),
    startDate = startDate?.ifEmpty { null },
    endDate = endDate?.ifEmpty { null },
)

internal fun JsCap.toDomain() = RewardCap(id, limit, capBases.getValue(basis), periodOf(period))

internal fun JsCard.toDomain() = RewardCard(
    statementDay = statementDay,
    postingDays = postingDays ?: 0,
    rounding = roundings.getValue(rounding),
    planPolicy = planPolicies.getValue(planPolicy),
    planSwitches = planSwitches.map { PlanSwitch(it.planId, it.from) },
    rules = rules.map { it.toDomain() },
    caps = caps.map { it.toDomain() },
)

internal fun JsPurchase.toDomain() = Purchase(amount, date, paymentToolId, overseas, postedOn, channelId, categoryId)

internal fun JsLine.toDomain() = RewardLine(
    ruleId = ruleId,
    unit = rewardUnits.getValue(unit),
    units = units,
    amount = amount,
    share = statement?.let { StatementShare(it, exact ?: 0.0) },
    cap = capId?.let { CapUse(it, capPeriod ?: return@let null, capUsed ?: 0.0) },
)

internal fun RewardLine.toJs() = jsObject<JsLine> {
    val line = this@toJs
    ruleId = line.ruleId
    unit = unitKeys.getValue(line.unit)
    units = line.units
    amount = line.amount
    line.share?.let {
        exact = it.exact
        statement = it.statement
    }
    line.cap?.let {
        capId = it.capId
        capPeriod = it.period
        capUsed = it.used
    }
}

internal fun JsSchedule.toDomain() = LedgerSchedule(statementDay, closings.asList())

internal fun JsRecordedPurchase.toDomain() = RecordedPurchase(
    channelId = channelId,
    channelName = channelName,
    cardId = cardId,
    paymentToolId = paymentToolId,
    note = note,
    amount = amount,
    date = date,
    recordedAt = Date(createdAt).toInstant(),
)

internal fun PurchaseSuggestion.toJs() = jsObject<JsSuggestion> {
    val suggestion = this@toJs
    channelId = suggestion.channelId
    channelName = suggestion.channelName
    cardId = suggestion.cardId
    paymentToolId = suggestion.paymentToolId
    note = suggestion.note
    amount = suggestion.amount
    days = suggestion.days
}
