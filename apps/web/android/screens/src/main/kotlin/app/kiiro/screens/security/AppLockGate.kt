package app.kiiro.screens.security

import android.os.Build
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import androidx.activity.compose.LocalActivity
import androidx.annotation.ChecksSdkIntAtLeast
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.fragment.app.FragmentActivity
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.withResumed
import app.kiiro.data.settings.AppLock
import app.kiiro.design.BrandMark
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.LocalLocked
import app.kiiro.design.PaperBackground
import app.kiiro.design.Text
import app.kiiro.design.Typography

@ChecksSdkIntAtLeast(api = Build.VERSION_CODES.TIRAMISU)
private val hidesRecents = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU

@Composable
fun AppLockGate(content: @Composable () -> Unit) {
    val model = hiltViewModel<AppLockViewModel>()
    val activity = LocalActivity.current as FragmentActivity
    val saved by model.lock.collectAsStateWithLifecycle()
    val lock = saved ?: return
    LifecycleEventEffect(Lifecycle.Event.ON_START) { model.show() }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { model.hide() }
    ScreenCapture(activity, lock)
    if (model.opened) {
        val locked = model.locked
        CompositionLocalProvider(LocalLocked provides locked) {
            Box(Modifier.fillMaxSize().graphicsLayer { alpha = if (locked) 0f else 1f }) { content() }
        }
    }
    if (model.locked) LockScreen(activity, model)
}

@Composable
private fun ScreenCapture(activity: FragmentActivity, lock: AppLock) {
    LaunchedEffect(lock) {
        activity.setSecure(!lock.allowScreenshots)
        if (hidesRecents) activity.setRecentsScreenshotEnabled(!lock.enabled)
    }
    if (hidesRecents) return
    LifecycleEventEffect(Lifecycle.Event.ON_PAUSE) { if (lock.enabled) activity.setSecure(true) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { activity.setSecure(!lock.allowScreenshots) }
}

private fun FragmentActivity.setSecure(secure: Boolean) =
    if (secure) window.addFlags(FLAG_SECURE) else window.clearFlags(FLAG_SECURE)

@Composable
private fun LockScreen(activity: FragmentActivity, model: AppLockViewModel) = Dialog(
    onDismissRequest = { activity.moveTaskToBack(true) },
    properties = DialogProperties(dismissOnClickOutside = false, usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(Unit) {
        lifecycle.withResumed {}
        model.unlock(activity)
    }
    PaperBackground {
        Column(
            Modifier.fillMaxSize().systemBarsPadding().verticalScroll(rememberScrollState()).padding(24.dp),
            Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            val width = Modifier.widthIn(max = 272.dp).fillMaxWidth()
            BrandMark()
            Text("KIIRO 已鎖定", style = Kiiro.type.xl, weight = Typography.Bold)
            ErrorNote(model.leaving.error ?: model.unlocking.error, width)
            Button("解鎖", { model.unlock(activity) }, width, ButtonKind.Primary, busy = model.unlocking.busy)
            if (model.isScreenLockMissing) Button("登出並關閉 App 鎖", model::leave, width, busy = model.leaving.busy)
        }
    }
}
