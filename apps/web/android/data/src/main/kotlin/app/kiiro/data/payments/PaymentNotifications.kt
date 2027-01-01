package app.kiiro.data.payments

import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import java.text.Collator
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class PaymentAccess(val listening: Boolean, val canPrompt: Boolean)

data class InstalledApp(val packageName: String, val name: String)

@Singleton
class PaymentNotifications @Inject constructor(@ApplicationContext private val context: Context) {
    private val preferences = context.getSharedPreferences(PaymentInbox.PREFERENCES, Context.MODE_PRIVATE)

    fun access() = PaymentAccess(
        listening = context.packageName in NotificationManagerCompat.getEnabledListenerPackages(context),
        canPrompt = NotificationManagerCompat.from(context).areNotificationsEnabled(),
    )

    suspend fun rules(): List<PaymentRule> = withContext(Dispatchers.IO) {
        preferences.getString(PaymentInbox.RULES, null)?.let { PaymentRule.parse(it) } ?: presetPaymentRules
    }

    suspend fun save(rules: List<PaymentRule>) = withContext(Dispatchers.IO) {
        val encoded = PaymentRule.encode(rules)
        preferences.edit(commit = true) { putString(PaymentInbox.RULES, encoded) }
    }

    fun samples() = PaymentSamples.all()

    suspend fun apps(): List<InstalledApp> = withContext(Dispatchers.IO) {
        val packages = context.packageManager
        packages.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .map { InstalledApp(it.activityInfo.packageName, it.loadLabel(packages).toString()) }
            .filter { it.packageName != context.packageName }
            .distinctBy { it.packageName }
            .sortedWith(compareBy(Collator.getInstance()) { it.name })
    }
}
