package app.kiiro.screens

import android.content.Intent
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation3.runtime.rememberNavBackStack
import app.kiiro.data.model.User
import app.kiiro.data.payments.DetectedPayment
import app.kiiro.data.session.Session
import app.kiiro.data.settings.Settings
import app.kiiro.data.settings.ThemeChoice
import app.kiiro.design.BrandMark
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.ErrorNote
import app.kiiro.design.KiiroTheme
import app.kiiro.design.PaperBackground
import app.kiiro.screens.login.ConnectionScreen
import app.kiiro.screens.login.InterfaceSwitch
import app.kiiro.screens.login.LoginScreen
import app.kiiro.screens.navigation.LeavePrompt
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.Shell
import app.kiiro.screens.payments.PaymentRecords
import app.kiiro.screens.payments.PermissionsGate
import app.kiiro.screens.registration.RegistrationReminders
import app.kiiro.screens.security.AppLockGate
import app.kiiro.screens.update.AppUpdateCheck
import app.kiiro.screens.update.AppUpdatePrompt
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

@AndroidEntryPoint
class NativeActivity : FragmentActivity() {
    @Inject
    lateinit var payments: PaymentRecords

    private val model by viewModels<AppViewModel>()
    private var payment by mutableStateOf<DetectedPayment?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) payment = payments.take(intent)
        setContent { App() }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        payments.take(intent)?.let { payment = it }
    }

    @Composable
    private fun App() {
        val saved by model.settings.collectAsStateWithLifecycle()
        val session by model.session.collectAsStateWithLifecycle()
        val settings = saved ?: return
        val dark = when (settings.theme) {
            ThemeChoice.System -> isSystemInDarkTheme()
            ThemeChoice.Light -> false
            ThemeChoice.Dark -> true
        }
        LaunchedEffect(dark) {
            WindowCompat.getInsetsController(window, window.decorView).run {
                isAppearanceLightStatusBars = !dark
                isAppearanceLightNavigationBars = !dark
            }
        }
        AppUpdateCheck()
        KiiroTheme(dark, settings.idleMotion) {
            PaperBackground {
                AppLockGate {
                    if (session !is Session.SignedIn) LeavePrompt()
                    PermissionsGate {
                        when (val current = session) {
                            is Session.Restoring -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { BrandMark(moving = true) }
                            is Session.Failed -> RestoreFailed(current.error.message)
                            is Session.SignedIn -> SignedIn(current.user)
                            is Session.SignedOut -> SignedOut(settings)
                        }
                    }
                    AppUpdatePrompt()
                }
            }
        }
    }

    @Composable
    private fun SignedIn(user: User) {
        val stack = rememberNavBackStack(Route.Calendar)
        val navigator = remember(stack) { Navigator(stack) }
        LaunchedEffect(payment) {
            val detected = payment ?: return@LaunchedEffect
            navigator.open(payments.resolve(detected))
            payment = null
        }
        RegistrationReminders()
        Shell(user, navigator)
    }

    @Composable
    private fun SignedOut(settings: Settings) =
        if (settings.needsConnection) ConnectionScreen(settings.serverUrl) else LoginScreen(settings)

    @Composable
    private fun RestoreFailed(message: String?) = Column(
        Modifier.fillMaxSize().padding(24.dp),
        Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
        Alignment.CenterHorizontally,
    ) {
        BrandMark()
        ErrorNote(model.leaving.error ?: message)
        Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
            Button("重試", model::restore, Modifier.fillMaxWidth(), ButtonKind.Primary)
            Button("更換連線方式", model::changeConnection, Modifier.fillMaxWidth(), busy = model.leaving.busy)
            InterfaceSwitch(Modifier.fillMaxWidth())
        }
    }
}
