package app.kiiro.screens.rules

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.kiiro.data.model.Cap
import app.kiiro.data.model.CardInput
import app.kiiro.data.model.Matcher
import app.kiiro.data.model.Rule
import app.kiiro.data.model.SpendTarget
import app.kiiro.data.model.toDomain
import app.kiiro.design.formatExact
import app.kiiro.domain.CapBasis
import app.kiiro.domain.Purchase
import app.kiiro.domain.RewardCard
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.RewardUnit
import app.kiiro.domain.calculateRewards
import app.kiiro.domain.todayInTaipei
import java.util.UUID
import app.kiiro.domain.RewardCap as DomainCap

private const val BASE = "base"
private const val BONUS = "bonus"
private val webAddress = Regex("""https?://\S{1,500}""")
private val sampleAmounts = listOf(300.0, 1_000.0, 3_000.0, 10_000.0)

private fun newId() = UUID.randomUUID().toString()

private fun createRule() = Rule(newId(), "", 0.0, RewardUnit.Cash, 1.0, BONUS, Matcher())

data class RewardSample(val amount: Double, val units: Double, val value: Double)

enum class Stacking(val title: String) {
    Base("基本回饋"),
    Highest("加碼,多個符合時取最高"),
    Separate("加碼,與其他回饋相加"),
}

class RuleDraft(private val card: CardInput, original: Rule?) {
    var rule by mutableStateOf(original ?: createRule())
        private set
    var rate by mutableStateOf(original?.let { formatExact(it.rate) }.orEmpty())
    var unitValue by mutableStateOf(formatExact(rule.unitValue))
        private set
    var cap by mutableStateOf(card.caps.find { it.id == original?.capId })
    var sharesValue by mutableStateOf(false)
    var active by mutableStateOf<RulePart?>(null)
    var planPolicy by mutableStateOf(card.planPolicy)

    val statementDay get() = card.statementDay
    val kind get() = card.kind
    val caps get() = card.caps

    val result get() = rule.copy(
        rate = rate.toDoubleOrNull() ?: 0.0,
        unitValue = unitValue.toDoubleOrNull() ?: 0.0,
        capId = cap?.id,
        spendTarget = rule.spendTarget?.takeIf { it.amount > 0 || (it.count ?: 0) > 0 },
    )

    val hasValidUrl get() = rule.requirement?.url.let { it == null || webAddress.matches(it) }

    val isValid get() = rule.name.isNotBlank() && rate.toDoubleOrNull().let { it != null && it in 0.0..100.0 } &&
        result.unitValue > 0 && cap.let { it == null || it.limit > 0 } && hasValidUrl

    private fun differs(other: Rule) = other.id != rule.id && other.unit == rule.unit && other.unitValue != result.unitValue

    val differingRules get() = if (result.unitValue > 0 && rule.unit != RewardUnit.Cash) card.rules.count(::differs) else 0

    val stacking get() = when (rule.stackGroup) {
        BASE -> Stacking.Base
        BONUS -> Stacking.Highest
        else -> Stacking.Separate
    }

    val stackName get() = when (stacking) {
        Stacking.Base -> "算基本回饋"
        Stacking.Highest -> "和其他加碼取最高"
        Stacking.Separate -> "和其他回饋相加"
    }

    val samples: List<RewardSample>
        get() {
            val sample = result.copy(stackGroup = BASE, match = Matcher(), planId = null, minAmount = null, spendTarget = null, requirement = null, startDate = null, endDate = null)
            val limits = listOfNotNull(cap?.let { DomainCap(it.id, it.limit, it.basis, it.period) })
            val rewards = RewardCard(card.statementDay, card.postingDays ?: 0, card.rounding, card.planPolicy, rules = listOf(sample.toDomain()), caps = limits)
            return sampleAmounts.map { amount ->
                val line = rewards.calculateRewards(Purchase(amount, todayInTaipei(), "", overseas = false)).firstOrNull()
                RewardSample(amount, line?.units ?: 0.0, line?.amount ?: 0.0)
            }
        }

    fun update(change: (Rule) -> Rule) {
        rule = change(rule)
    }

    fun updateMatch(change: (Matcher) -> Matcher) = update { it.copy(match = change(it.match)) }

    fun updateTarget(change: (SpendTarget) -> SpendTarget) =
        update { it.copy(spendTarget = change(it.spendTarget ?: SpendTarget(amount = 0.0, period = RewardPeriod.Month))) }

    fun toggle(part: RulePart) {
        active = part.takeIf { it != active }
    }

    fun stack(stacking: Stacking) = update {
        it.copy(
            stackGroup = when (stacking) {
                Stacking.Base -> BASE
                Stacking.Highest -> BONUS
                Stacking.Separate -> it.id
            },
        )
    }

    fun changeUnit(unit: RewardUnit) {
        val value = card.rules.find { it.unit == unit }?.unitValue ?: if (unit == RewardUnit.Mile) 0.4 else 1.0
        update { it.copy(unit = unit) }
        unitValue = formatExact(value)
        sharesValue = false
    }

    fun changeUnitValue(text: String) {
        unitValue = text
        sharesValue = true
    }

    fun selectCap(id: String?) {
        cap = id?.let { chosen -> card.caps.find { it.id == chosen } ?: Cap(newId(), 0.0, CapBasis.Reward, RewardPeriod.Month) }
    }

    fun sharedBy(capId: String) = card.rules.filter { it.capId == capId && it.id != rule.id }.map { it.name }

    fun toCard(): CardInput {
        val shares = sharesValue && differingRules > 0
        val saved = card.withRule(result, rule.id, cap).copy(planPolicy = planPolicy)
        return if (shares) saved.copy(rules = saved.rules.map { if (differs(it)) it.copy(unitValue = result.unitValue) else it }) else saved
    }
}
