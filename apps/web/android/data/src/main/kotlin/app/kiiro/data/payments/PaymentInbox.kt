package app.kiiro.data.payments

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import androidx.core.content.edit

data class DetectedPayment(
    val amount: Double,
    val item: String,
    val text: String,
    val paymentToolId: String,
    val postedAt: Long,
)

object PaymentInbox {
    const val PREFERENCES = "payment-notifications"
    const val RULES = "rules"
    const val AMOUNT = "app.kiiro.ledger.AMOUNT"
    const val ITEM = "app.kiiro.ledger.ITEM"
    const val TEXT = "app.kiiro.ledger.TEXT"
    const val TOOL = "app.kiiro.ledger.TOOL"
    const val POSTED_AT = "app.kiiro.ledger.POSTED_AT"
    const val NOTIFICATION = "app.kiiro.ledger.NOTIFICATION"
    private const val LAST_OPENED = "last-opened"

    @JvmStatic
    fun take(context: Context, intent: Intent?): DetectedPayment? {
        if (intent == null || !intent.hasExtra(AMOUNT)) return null
        val preferences = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
        val notification = intent.getIntExtra(NOTIFICATION, 0)
        if (notification == preferences.getInt(LAST_OPENED, 0)) return null
        preferences.edit { putInt(LAST_OPENED, notification) }
        context.getSystemService(NotificationManager::class.java).cancel(notification)
        return DetectedPayment(
            amount = intent.getDoubleExtra(AMOUNT, 0.0),
            item = intent.getStringExtra(ITEM).orEmpty(),
            text = intent.getStringExtra(TEXT).orEmpty(),
            paymentToolId = intent.getStringExtra(TOOL).orEmpty(),
            postedAt = intent.getLongExtra(POSTED_AT, 0),
        )
    }
}
