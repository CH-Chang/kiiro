@file:UseSerializers(
    CapBasisSerializer::class,
    CardKindSerializer::class,
    PlanPolicySerializer::class,
    RegionSerializer::class,
    RewardPeriodSerializer::class,
    RewardUnitSerializer::class,
    RoundingSerializer::class,
)

package app.kiiro.data.model

import app.kiiro.domain.CapBasis
import app.kiiro.domain.CardKind
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.Region
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.RewardUnit
import app.kiiro.domain.Rounding
import kotlinx.serialization.Serializable
import kotlinx.serialization.UseSerializers

@Serializable
data class Matcher(
    val channelIds: List<String> = emptyList(),
    val categoryIds: List<String> = emptyList(),
    val paymentToolIds: List<String> = emptyList(),
    val excludedChannelIds: List<String> = emptyList(),
    val excludedCategoryIds: List<String> = emptyList(),
    val excludedPaymentToolIds: List<String> = emptyList(),
    val weekdays: List<Int> = emptyList(),
    val region: Region? = null,
)

@Serializable
data class SpendTarget(
    val amount: Double,
    val count: Int? = null,
    val minPurchase: Double? = null,
    val scope: String? = null,
    val period: RewardPeriod,
)

@Serializable
data class Requirement(val period: RewardPeriod, val metIn: List<String>, val url: String? = null)

@Serializable
data class Rule(
    val id: String,
    val name: String,
    val rate: Double,
    val unit: RewardUnit,
    val unitValue: Double,
    val stackGroup: String,
    val match: Matcher,
    val capId: String? = null,
    val planId: String? = null,
    val minAmount: Double? = null,
    val spendTarget: SpendTarget? = null,
    val requirement: Requirement? = null,
    val startDate: String? = null,
    val endDate: String? = null,
)

@Serializable
data class Cap(val id: String, val limit: Double, val basis: CapBasis, val period: RewardPeriod)

@Serializable
data class PlanSwitch(val planId: String, val from: String)

@Serializable
data class Card(
    val id: String,
    val kind: CardKind = CardKind.Card,
    val owned: Boolean = true,
    val archived: Boolean = false,
    val catalogId: String?,
    val bankCode: String,
    val bankName: String,
    val name: String,
    val imageUrl: String? = null,
    val note: String,
    val overseasFeeRate: Double,
    val statementDay: Int,
    val postingDays: Int? = null,
    val rounding: Rounding,
    val planPolicy: PlanPolicy,
    val planSwitches: List<PlanSwitch>,
    val rules: List<Rule>,
    val caps: List<Cap>,
) {
    val label get() = "$bankName $name"
    val isCard get() = kind == CardKind.Card

    fun toInput() = CardInput(
        kind, owned, catalogId, bankCode, bankName, name, imageUrl, note, overseasFeeRate,
        statementDay, postingDays, rounding, planPolicy, planSwitches, rules, caps,
    )

    val rewards by lazy { toRewardCard() }
}

@Serializable
data class CardInput(
    val kind: CardKind,
    val owned: Boolean,
    val catalogId: String?,
    val bankCode: String,
    val bankName: String,
    val name: String,
    val imageUrl: String?,
    val note: String,
    val overseasFeeRate: Double,
    val statementDay: Int,
    val postingDays: Int?,
    val rounding: Rounding,
    val planPolicy: PlanPolicy,
    val planSwitches: List<PlanSwitch>,
    val rules: List<Rule>,
    val caps: List<Cap>,
)
