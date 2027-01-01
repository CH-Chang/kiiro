package app.kiiro.screens

import app.kiiro.data.model.Channel
import app.kiiro.data.payments.DetectedPayment
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.payments.toRecord
import kotlin.time.Instant
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PaymentsTest {
    private val channels = listOf(Channel("short", "food", "街角"), Channel("store", "food", "街角超商"))
    private val lastFours = mapOf("card" to "1234")
    private val payment = DetectedPayment(185.0, "", "", "line-pay", Instant.parse("2026-10-05T16:30:00Z").toEpochMilliseconds())

    @Test
    fun fillsInTheChannelCardAndLocalDate() {
        val expected = Route.Record(amount = 185.0, date = "2026-10-06", cardId = "card", channelId = "store", paymentToolId = "line-pay")
        assertEquals(expected, payment.copy(text = "付款完成 街角 超商 卡號末四碼1234 NT$185").toRecord(channels, lastFours))
    }

    @Test
    fun keepsAnUnknownStoreAsTheNote() {
        val record = payment.copy(item = "小吃店", text = "訂單 991234 付款完成").toRecord(channels, lastFours)
        assertEquals("小吃店", record.note)
        assertNull(record.channelId)
        assertNull(record.cardId)
    }
}
