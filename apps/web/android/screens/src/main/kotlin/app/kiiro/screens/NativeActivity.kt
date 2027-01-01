package app.kiiro.screens

import android.app.NotificationManager
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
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
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation3.runtime.rememberNavBackStack
import app.kiiro.data.model.User
import app.kiiro.data.session.Session
import app.kiiro.data.settings.ThemeChoice
import app.kiiro.design.BrandMark
import app.kiiro.design.Button
import app.kiiro.design.ErrorNote
import app.kiiro.design.KiiroTheme
import app.kiiro.design.PaperBackground
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.login.ConnectionScreen
import app.kiiro.screens.login.LoginScreen
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.Shell
import dagger.hilt.android.AndroidEntryPoint
import kotlin.time.Clock
import kotlin.time.Instant

private const val EXTRAS = "app.kiiro.ledger"

@AndroidEntryPoint
class NativeActivity : ComponentActivity() {
    private val model by viewModels<AppViewModel>()
    private var payment by mutableStateOf<Route.Record?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) payment = paymentFrom(intent)
        setContent { App() }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        payment = paymentFrom(intent)
    }

    private fun paymentFrom(intent: Intent): Route.Record? {
        val amount = intent.getDoubleExtra("$EXTRAS.AMOUNT", 0.0)
        if (amount <= 0) return null
        getSystemService(NotificationManager::class.java).cancel(intent.getIntExtra("$EXTRAS.NOTIFICATION", 0))
        val postedAt = intent.getLongExtra("$EXTRAS.POSTED_AT", Clock.System.now().toEpochMilliseconds())
        return Route.Record(
            amount = amount,
            date = todayInTaipei(Instant.fromEpochMilliseconds(postedAt)),
            note = intent.getStringExtra("$EXTRAS.ITEM")?.ifEmpty { null },
            paymentToolId = intent.getStringExtra("$EXTRAS.TOOL")?.ifEmpty { null },
        )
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
        KiiroTheme(dark, settings.idleMotion) {
            PaperBackground {
                when (val current = session) {
                    is Session.Restoring -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { BrandMark(moving = true) }
                    is Session.Failed -> RestoreFailed(current.error.message)
                    is Session.SignedIn -> SignedIn(current.user)
                    is Session.SignedOut -> if (settings.serverUrl.isEmpty()) ConnectionScreen() else LoginScreen(settings.serverUrl)
                }
            }
        }
    }

    @Composable
    private fun SignedIn(user: User) {
        val stack = rememberNavBackStack(Route.Calendar)
        val navigator = remember(stack) { Navigator(stack) }
        LaunchedEffect(payment) {
            payment?.let(navigator::open)
            payment = null
        }
        Shell(user, navigator)
    }

    @Composable
    private fun RestoreFailed(message: String?) = Column(
        Modifier.fillMaxSize().padding(24.dp),
        Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
        Alignment.CenterHorizontally,
    ) {
        BrandMark()
        ErrorNote(message)
        Button("重試", model::restore)
    }
}
