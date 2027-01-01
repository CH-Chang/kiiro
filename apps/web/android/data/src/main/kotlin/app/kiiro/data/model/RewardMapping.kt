package app.kiiro.data.model

import app.kiiro.domain.CategoryLink
import app.kiiro.domain.Requirement as RewardRequirement
import app.kiiro.domain.PlanSwitch as RewardPlanSwitch
import app.kiiro.domain.SpendTarget as RewardTarget
import app.kiiro.domain.RewardCap
import app.kiiro.domain.RewardCard
import app.kiiro.domain.RewardMatcher
import app.kiiro.domain.RewardRule

private fun Matcher.toDomain() = RewardMatcher(
    channelIds = channelIds,
    categoryIds = categoryIds,
    paymentToolIds = paymentToolIds,
    excludedChannelIds = excludedChannelIds,
    excludedCategoryIds = excludedCategoryIds,
    excludedPaymentToolIds = excludedPaymentToolIds,
    weekdays = weekdays,
    region = region,
)

private fun SpendTarget.toDomain() = RewardTarget(
    amount = amount,
    period = period,
    count = count ?: 0,
    minPurchase = minPurchase ?: 0.0,
    matchingOnly = scope == "rule",
)

fun Rule.toDomain() = RewardRule(
    id = id,
    name = name,
    rate = rate,
    unit = unit,
    unitValue = unitValue,
    stackGroup = stackGroup,
    match = match.toDomain(),
    capId = capId,
    planId = planId,
    minAmount = minAmount ?: 0.0,
    spendTarget = spendTarget?.toDomain(),
    requirement = requirement?.let { RewardRequirement(it.period, it.metIn, it.url) },
    startDate = startDate,
    endDate = endDate,
)

internal fun Card.toRewardCard() = RewardCard(
    statementDay = statementDay,
    postingDays = postingDays ?: 0,
    rounding = rounding,
    planPolicy = planPolicy,
    planSwitches = planSwitches.map { RewardPlanSwitch(it.planId, it.from) },
    rules = rules.map(Rule::toDomain),
    caps = caps.map { RewardCap(it.id, it.limit, it.basis, it.period) },
)

fun Category.toLink() = CategoryLink(id, parentId)
