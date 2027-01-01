package app.kiiro.data.payments

import app.kiiro.data.KiiroException
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

private const val MAX_TEXT_LENGTH = 600

private val ruleJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = true
}

enum class MatchStatus(val key: String) {
    Matched("matched"),
    NotIncluded("not-included"),
    Excluded("excluded"),
    NoAmount("no-amount"),
}

data class PaymentMatch(val status: MatchStatus, val amount: Double = 0.0, val item: String = "")

@Serializable
data class PaymentRule(
    val id: String = "",
    val name: String = "",
    val packageName: String = "",
    val paymentToolId: String = "",
    val enabled: Boolean = false,
    val includePattern: String = "",
    val excludePattern: String = "",
    val amountPattern: String = "",
    val itemPattern: String = "",
) {
    @Throws(KiiroException::class)
    fun find(notification: String): PaymentMatch = compile().find(notification.take(MAX_TEXT_LENGTH))

    internal fun compile() = PaymentPatterns(
        include = compile("條件", includePattern),
        exclude = excludePattern.ifEmpty { null }?.let { compile("排除", it) },
        amount = compile("金額", amountPattern),
        item = itemPattern.ifEmpty { null }?.let { compile("項目", it) },
    )

    private fun compile(label: String, pattern: String) = try {
        Regex(pattern)
    } catch (_: IllegalArgumentException) {
        throw KiiroException("${label}正則格式不正確")
    }

    companion object {
        @JvmStatic
        @Throws(KiiroException::class)
        fun parse(json: String): List<PaymentRule> = decode<List<PaymentRule>>(json).onEach { it.compile() }

        @JvmStatic
        @Throws(KiiroException::class)
        fun match(patterns: String, text: String): PaymentMatch = decode<PaymentRule>(patterns).find(text)

        internal fun encode(rules: List<PaymentRule>) = ruleJson.encodeToString(rules.onEach { it.compile() })

        private inline fun <reified T> decode(json: String): T = try {
            ruleJson.decodeFromString<T>(json)
        } catch (_: SerializationException) {
            throw KiiroException("通知規則格式不正確")
        }
    }
}

internal class PaymentPatterns(
    private val include: Regex,
    private val exclude: Regex?,
    private val amount: Regex,
    private val item: Regex?,
) {
    fun find(text: String): PaymentMatch {
        if (!include.containsMatchIn(text)) return PaymentMatch(MatchStatus.NotIncluded)
        if (exclude?.containsMatchIn(text) == true) return PaymentMatch(MatchStatus.Excluded)
        val value = amount.capture(text).replace(",", "").toDoubleOrNull() ?: 0.0
        if (!(value > 0)) return PaymentMatch(MatchStatus.NoAmount)
        return PaymentMatch(MatchStatus.Matched, value, item?.capture(text).orEmpty())
    }

    private fun Regex.capture(text: String): String {
        val groups = find(text)?.groups ?: return ""
        return (groups.drop(1).firstNotNullOfOrNull { it?.value } ?: groups[0]?.value).orEmpty().trim()
    }
}
