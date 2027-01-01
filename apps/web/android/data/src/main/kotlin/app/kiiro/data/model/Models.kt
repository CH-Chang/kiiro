package app.kiiro.data.model

import app.kiiro.domain.sourcesOf
import app.kiiro.domain.LedgerSchedule
import app.kiiro.domain.Region
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class User(val id: String, val email: String, val name: String, val photoUrl: String?)

@Serializable
enum class LedgerRole {
    @SerialName("owner") Owner,
    @SerialName("editor") Editor,
    @SerialName("viewer") Viewer,
}

@Serializable
data class Ledger(
    val id: String,
    val name: String,
    val shared: Boolean,
    val statementDay: Int?,
    val closings: List<String> = emptyList(),
    val ignoreRewards: Boolean = false,
    val ignoredRules: List<String> = emptyList(),
    val inviteCode: String? = null,
    val role: LedgerRole,
    val personal: Boolean = false,
) {
    val schedule get() = LedgerSchedule(statementDay, closings)
    val isWritable get() = role != LedgerRole.Viewer

    fun ignoresCard(cardId: String) = ignoreRewards || "$cardId:*" in ignoredRules
    fun ignoresRule(cardId: String, ruleId: String) = ignoresCard(cardId) || "$cardId:$ruleId" in ignoredRules
}

@Serializable
data class CardLabel(val bankCode: String, val bankName: String, val name: String)

@Serializable
data class Entry(
    val id: String,
    val userId: String,
    val date: String,
    val amount: Double,
    val fee: Double,
    val reward: Double,
    val net: Double,
    val channelName: String,
    val categoryId: String?,
    val paymentName: String,
    val note: String,
    val card: CardLabel? = null,
)

@Serializable
data class Category(
    val id: String,
    val name: String,
    val icon: String,
    val color: String,
    val parentId: String? = null,
    val userId: String = "",
)

@Serializable
data class Channel(
    val id: String,
    val categoryId: String,
    val name: String,
    @Serializable(RegionSerializer::class) val region: Region? = null,
)

@Serializable
data class PaymentTool(val id: String, val name: String, val needsCard: Boolean, val userId: String = "") {
    val sources get() = sourcesOf(id, needsCard)
}

@Serializable
data class Purchase(
    val id: String,
    val paymentToolId: String,
    val channelId: String?,
    val amount: Double,
    val overseas: Boolean,
    val date: String,
    val postedOn: String?,
)

@Serializable
data class TransactionInput(
    val id: String,
    val cardId: String?,
    val paymentToolId: String,
    val channelId: String?,
    val amount: Double,
    val overseas: Boolean,
    val date: String,
    val postedOn: String? = null,
    val note: String,
    val ledgerIds: List<String>,
) {
    fun purchase(amount: Double = this.amount) =
        Purchase(id, paymentToolId, channelId, amount, overseas, date, postedOn)
}

@Serializable
data class QuoteLine(val ruleId: String, val amount: Double)

@Serializable
data class Quote(val cardId: String, val lines: List<QuoteLine>, val fee: Double, val net: Double) {
    val saved get() = lines.sumOf { it.amount }
}

@Serializable
data class Period(val from: String, val to: String)


@Serializable
data class LedgerInput(
    val name: String,
    val shared: Boolean,
    val statementDay: Int?,
    val ignoreRewards: Boolean,
    val ignoredRules: List<String>,
)

@Serializable
data class Member(
    val userId: String,
    val name: String,
    val email: String? = null,
    val role: LedgerRole,
    val accepted: Boolean = true,
)

@Serializable
data class Invitation(val ledgerId: String, val ledgerName: String, val inviter: String)

@Serializable
data class CategoryInput(val id: String?, val name: String, val icon: String, val color: String, val parentId: String?)

@Serializable
data class SpendProgress(val amount: Double, val count: Int)

@Serializable
data class Suggestion(
    val channelId: String?,
    val channelName: String,
    val note: String,
    val amount: Double,
    val cardId: String?,
    val paymentToolId: String,
    val days: Int,
)

@Serializable
data class CardSecrets(val lastFour: String, val expiry: String)
