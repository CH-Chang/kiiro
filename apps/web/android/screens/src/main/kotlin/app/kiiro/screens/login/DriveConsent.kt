package app.kiiro.screens.login

import android.app.Activity
import android.content.Intent
import android.content.IntentSender
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import java.util.UUID
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine

suspend fun Activity.askConsent(sender: IntentSender): Intent? = suspendCancellableCoroutine { continuation ->
    val registry = (this as ComponentActivity).activityResultRegistry
    lateinit var launcher: ActivityResultLauncher<IntentSenderRequest>
    launcher = registry.register(UUID.randomUUID().toString(), ActivityResultContracts.StartIntentSenderForResult()) {
        launcher.unregister()
        if (continuation.isActive) continuation.resume(it.data)
    }
    continuation.invokeOnCancellation { launcher.unregister() }
    launcher.launch(IntentSenderRequest.Builder(sender).build())
}
