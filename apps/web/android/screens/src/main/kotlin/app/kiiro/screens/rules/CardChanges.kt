package app.kiiro.screens.rules

import app.kiiro.data.model.Cap
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardInput
import app.kiiro.data.model.PlanSwitch
import app.kiiro.data.model.Rule
import app.kiiro.domain.addDays
import app.kiiro.domain.monthKey
import app.kiiro.domain.rewardPeriodKey

fun CardInput.withRule(rule: Rule?, ruleId: String, cap: Cap? = null): CardInput {
    val index = rules.indexOfFirst { it.id == ruleId }
    val updated = rules.filterTo(mutableListOf()) { it.id != ruleId }
    if (rule != null) updated.add(if (index < 0) updated.size else index, rule.copy(capId = cap?.id))
    val used = updated.mapTo(mutableSetOf()) { it.capId }
    val kept = caps.filter { it.id != cap?.id } + listOfNotNull(cap)
    return copy(rules = updated, caps = kept.filter { it.id in used })
}

fun Rule.withRequirement(met: Boolean, statementDay: Int, today: String): Rule {
    val current = requirement ?: return this
    val key = rewardPeriodKey(current.period, statementDay, today)
    return copy(requirement = current.copy(metIn = current.metIn - key + listOfNotNull(key.takeIf { met })))
}

private data class Conditions(val count: Int?, val minimum: Double?, val scope: String?, val url: String?)

private val Rule.conditions get() = Conditions(spendTarget?.count, spendTarget?.minPurchase, spendTarget?.scope, requirement?.url)

fun keepsConditions(sent: List<Rule>, saved: List<Rule>) =
    sent.size == saved.size && sent.zip(saved).all { (before, after) -> before.conditions == after.conditions }

fun earliestChangedStart(before: Card, after: Card): String? =
    ((after.rules - before.rules.toSet()) + (before.rules - after.rules.toSet())).mapNotNull { it.startDate }.minOrNull()

fun planOn(switches: List<PlanSwitch>, date: String) = switches.findLast { it.from <= date }?.planId

private fun tidy(switches: List<PlanSwitch>): List<PlanSwitch> {
    val sorted = switches.sortedBy { it.from }
    return sorted.filterIndexed { index, change -> change.planId != sorted.getOrNull(index - 1)?.planId }
}

fun startPlan(switches: List<PlanSwitch>, planId: String, from: String) =
    tidy(switches.filter { it.from != from } + PlanSwitch(planId, from))

fun paintPlan(switches: List<PlanSwitch>, planId: String, from: String, to: String): List<PlanSwitch> {
    val next = addDays(to, 1)
    val resumed = planOn(switches, next)?.let { PlanSwitch(it, next) }
    return tidy(switches.filter { it.from < from || it.from > next } + PlanSwitch(planId, from) + listOfNotNull(resumed))
}

fun setMonthPlan(switches: List<PlanSwitch>, planId: String, month: String) =
    tidy(switches.filter { monthKey(it.from) != month } + PlanSwitch(planId, "$month-01"))
