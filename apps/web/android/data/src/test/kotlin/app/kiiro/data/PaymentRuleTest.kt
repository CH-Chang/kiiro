package app.kiiro.data

import app.kiiro.data.payments.MatchStatus
import app.kiiro.data.payments.PaymentMatch
import app.kiiro.data.payments.PaymentRule
import app.kiiro.data.payments.defaultPaymentRule
import app.kiiro.data.payments.presetPaymentRules
import java.io.File
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

@Serializable
private data class Presets(val apps: List<PaymentRule>, val patterns: PaymentRule)

@Serializable
private data class Sample(val text: String, val status: String, val amount: Double = 0.0, val item: String = "")

class PaymentRuleTest {
    private inline fun <reified T> read(path: String) = Json.decodeFromString<T>(File("../../$path").readText())

    @Test
    fun usesTheSamePresetsAsTheWebApp() {
        val presets = read<Presets>("src/features/payment-notifications/presets.json")
        assertEquals(presets.patterns, defaultPaymentRule)
        val expected = presets.apps.map {
            presets.patterns.copy(id = it.id, name = it.name, packageName = it.packageName, paymentToolId = "line-pay", includePattern = it.includePattern)
        }
        assertEquals(expected, presetPaymentRules)
    }

    @Test
    fun readsTheSameTextsAsTheWebApp() {
        for (sample in read<List<Sample>>("test/payment-texts.json")) {
            val match = defaultPaymentRule.find(sample.text)
            assertEquals(sample.text, sample.status, match.status.key)
            assertEquals(sample.text, sample.amount, match.amount, 0.001)
            assertEquals(sample.text, sample.item, match.item)
        }
    }

    @Test
    fun onlyAcceptsLineMessagesAboutLinePay() {
        val line = presetPaymentRules.first { it.id == "line" }
        assertEquals(185.0, line.find("LINE Pay\n付款完成 NT$185").amount, 0.0)
        assertEquals(MatchStatus.NotIncluded, line.find("小明\n晚餐付款 300 元").status)
    }

    @Test
    fun usesTheWholeMatchWithoutAGroup() {
        val rule = defaultPaymentRule.copy(amountPattern = "\\d+", itemPattern = "便當")
        assertEquals(PaymentMatch(MatchStatus.Matched, 90.0, "便當"), rule.find("付款 90 便當"))
    }

    @Test
    fun rejectsInvalidPatterns() {
        val error = assertThrows(KiiroException::class.java) { PaymentRule.parse("""[{"amountPattern":"("}]""") }
        assertEquals("金額正則格式不正確", error.message)
    }
}
