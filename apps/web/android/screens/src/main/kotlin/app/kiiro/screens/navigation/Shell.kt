package app.kiiro.screens.navigation

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import app.kiiro.data.model.User
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.Option
import app.kiiro.design.ProgressRibbon
import app.kiiro.design.Select
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.screens.calendar.CalendarScreen
import app.kiiro.screens.cards.CardsScreen
import app.kiiro.screens.channels.ChannelsScreen
import app.kiiro.screens.common.Celebration
import app.kiiro.screens.common.LocalCatalog
import app.kiiro.screens.ledgers.LedgersScreen
import app.kiiro.screens.ledgers.ReportScreen
import app.kiiro.screens.login.DriveReconnect
import app.kiiro.screens.record.QuickBar
import app.kiiro.screens.record.RecordScreen
import app.kiiro.screens.rules.RulesScreen
import app.kiiro.screens.settings.SettingsDetailScreen
import app.kiiro.screens.settings.SettingsScreen

@Composable
fun Shell(user: User, navigator: Navigator, model: ShellViewModel = hiltViewModel()) {
    val catalog by model.catalog.collectAsStateWithLifecycle()
    val loading by model.loading.collectAsStateWithLifecycle()
    val recording = navigator.current is Route.Record
    var reward by remember { mutableStateOf<Double?>(null) }
    val scroll = remember(navigator) { PageScroll(navigator) }
    LeavePrompt(navigator.isHome)
    CompositionLocalProvider(LocalCatalog provides catalog) {
        Box(Modifier.fillMaxSize()) {
            Column {
                TopBar(navigator, model, Modifier.scrollShade(scroll))
                DriveReconnect()
                if (!recording) Invitations(model)
                Pages(user, navigator, { reward = it }, Modifier.weight(1f).nestedScroll(scroll))
            }
            if (!recording) {
                Column(Modifier.align(Alignment.BottomCenter).imePadding()) {
                    SuggestionPrompt(model, navigator)
                    QuickBar(model, navigator)
                }
            }
            ProgressRibbon(loading, startDelay = 300, Modifier.statusBarsPadding().fillMaxWidth().height(4.dp))
            reward?.let { Celebration(it) { reward = null } }
        }
    }
}

@Composable
private fun TopBar(navigator: Navigator, model: ShellViewModel, modifier: Modifier) {
    val colors = Kiiro.colors
    val book by model.book.collectAsStateWithLifecycle()
    Column(modifier.background(colors.paper.copy(alpha = 0.9f)).statusBarsPadding().padding(top = 6.dp)) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("KIIRO", Modifier.onPress { navigator.show(Tab.Calendar) }, Kiiro.type.figure(Kiiro.type.lg))
            Select(
                options = book?.ledgers.orEmpty().map { Option(it.id, if (it.shared) "${it.name}(共用)" else it.name) },
                selected = book?.ledger?.id,
                onSelect = model::selectLedger,
                modifier = Modifier.widthIn(max = 224.dp),
                label = "目前帳本",
                placeholder = "載入中",
            )
        }
        Tabs(navigator)
        Divider()
    }
}

@Composable
private fun Tabs(navigator: Navigator) {
    val marker = Kiiro.colors.marker
    val selected = navigator.current.tab
    val index by animateFloatAsState((selected?.ordinal ?: 0).toFloat(), tween(480, easing = Motion.Spring), label = "tab")
    val shown by animateFloatAsState(if (selected == null) 0f else 1f, tween(200), label = "tab")
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp).drawBehind {
            val width = size.width / Tab.entries.size
            val height = 4.dp.toPx()
            drawRect(marker, Offset(index * width, size.height - height), Size(width, height), alpha = shown)
        },
    ) {
        for (tab in Tab.entries) {
            Box(Modifier.weight(1f).height(44.dp).onPress { navigator.show(tab) }, contentAlignment = Alignment.Center) {
                val isCurrent = tab == selected
                Text(
                    tab.title,
                    style = Kiiro.type.sm,
                    color = if (isCurrent) Kiiro.colors.ink else Kiiro.colors.muted,
                    weight = if (isCurrent) Typography.Bold else null,
                )
            }
        }
    }
}

@Composable
private fun Pages(user: User, navigator: Navigator, onReward: (Double) -> Unit, modifier: Modifier) {
    val density = LocalDensity.current
    val arrival = with(density) { 56.dp.roundToPx() }
    val departure = with(density) { 36.dp.roundToPx() }
    val move = { forward: Boolean ->
        val direction = if (forward) 1 else -1
        (fadeIn(tween(440, easing = Motion.Glide)) + slideInHorizontally(tween(440, easing = Motion.Glide)) { direction * arrival }) togetherWith
            (fadeOut(tween(160)) + slideOutHorizontally(tween(160)) { -direction * departure })
    }
    NavDisplay(
        backStack = navigator.stack,
        modifier = modifier,
        onBack = navigator::back,
        entryDecorators = listOf(rememberSaveableStateHolderNavEntryDecorator(), rememberViewModelStoreNavEntryDecorator()),
        transitionSpec = { move(navigator.isForward) },
        popTransitionSpec = { move(navigator.isForward) },
        predictivePopTransitionSpec = { move(false) },
        entryProvider = entryProvider {
            entry<Route.Calendar> { CalendarScreen(user, navigator) }
            entry<Route.Cards> { CardsScreen(it.cardId, navigator) }
            entry<Route.Rules> { RulesScreen(it.cardId, navigator) }
            entry<Route.Ledgers> { LedgersScreen(user, navigator) }
            entry<Route.Report> { ReportScreen(user, navigator) }
            entry<Route.Channels> { ChannelsScreen(navigator) }
            entry<Route.Settings> { SettingsScreen(navigator) }
            entry<Route.SettingsDetail> { SettingsDetailScreen(it.section, user, navigator) }
            entry<Route.Record> { RecordScreen(it, user, navigator, onReward) }
        },
    )
}

@Composable
private fun Invitations(model: ShellViewModel) {
    val invitations by model.invitations.collectAsStateWithLifecycle()
    val marker = Kiiro.colors.marker
    if (invitations.isEmpty() && model.answering.error == null) return
    Column(Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp), Arrangement.spacedBy(12.dp)) {
        for (invitation in invitations) {
            Column(
                Modifier.fillMaxWidth().drawBehind { drawRect(marker, size = Size(4.dp.toPx(), size.height)) }.padding(start = 20.dp, top = 8.dp, bottom = 8.dp),
                Arrangement.spacedBy(8.dp),
            ) {
                Text("${invitation.inviter} 邀請你加入「${invitation.ledgerName}」", style = Kiiro.type.sm)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val enabled = !model.answering.busy
                    Button("加入", { model.answer(invitation.ledgerId, true) }, kind = ButtonKind.Primary, enabled = enabled)
                    Button("拒絕", { model.answer(invitation.ledgerId, false) }, kind = ButtonKind.Quiet, enabled = enabled)
                }
            }
        }
        model.answering.error?.let { error ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                ErrorNote(error, Modifier.weight(1f))
                Button("關閉", model.answering::reset, kind = ButtonKind.Quiet)
            }
        }
    }
}
