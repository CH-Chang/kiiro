package app.kiiro.design

import android.os.Build
import android.view.WindowManager
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider

@Composable
fun Page(
    title: String,
    modifier: Modifier = Modifier,
    onBack: (() -> Unit)? = null,
    scroll: ScrollState = rememberScrollState(),
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) = Column(
    modifier.fillMaxSize().verticalScroll(scroll).padding(start = 16.dp, top = 16.dp, end = 16.dp, bottom = 96.dp),
    verticalArrangement = Arrangement.spacedBy(24.dp),
) {
    PageHeader(title, onBack = onBack, actions = actions)
    Column(Modifier.rise(1), Arrangement.spacedBy(24.dp), content = content)
}

@Composable
fun PageHeader(title: String, modifier: Modifier = Modifier, onBack: (() -> Unit)? = null, actions: @Composable RowScope.() -> Unit = {}) = Row(
    modifier.fillMaxWidth().heightIn(min = ControlHeight).rise(0),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    onBack?.let { IconButton(R.drawable.icon_arrow_left, "返回", it) }
    Text(title, Modifier.weight(1f), Kiiro.type.xl, weight = Typography.Bold, maxLines = 1)
    actions()
}

@Composable
fun Panel(title: String, modifier: Modifier = Modifier, action: @Composable () -> Unit = {}, content: @Composable ColumnScope.() -> Unit) =
    Column(modifier.fillMaxWidth()) {
        val ink = Kiiro.colors.ink
        Row(
            Modifier
                .fillMaxWidth()
                .drawBehind { drawRect(ink, Offset(0f, size.height - 2.dp.toPx()), Size(size.width, 2.dp.toPx())) }
                .padding(bottom = 6.dp)
                .heightIn(min = ControlHeight),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(title, Modifier.weight(1f, fill = false), weight = Typography.Bold)
            action()
        }
        Spacer(Modifier.height(12.dp))
        content()
    }

@Composable
fun Divider(modifier: Modifier = Modifier) = Spacer(modifier.fillMaxWidth().height(1.dp).background(Kiiro.colors.line))

@Composable
fun ErrorNote(message: String?, modifier: Modifier = Modifier) {
    val danger = Kiiro.colors.danger
    message ?: return
    Text(
        message,
        modifier.fillMaxWidth().border(1.dp, danger, Corner).padding(horizontal = 12.dp, vertical = 8.dp),
        Kiiro.type.sm,
        danger,
    )
}

@Composable
fun EmptyState(title: String, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit = {}) {
    val marker = Kiiro.colors.marker
    Column(
        modifier
            .drawBehind { drawRect(marker, size = Size(4.dp.toPx(), size.height)) }
            .padding(start = 20.dp, top = 12.dp, bottom = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(title, color = Kiiro.colors.muted)
        content()
    }
}

fun Modifier.shimmer(base: Color, glint: Color, phase: () -> Float) = drawBehind {
    drawRect(base)
    val center = size.width * (1.9f - 2.8f * (1 - phase()))
    val reach = size.width * 0.5f
    drawRect(
        Brush.linearGradient(
            listOf(Color.Transparent, glint, Color.Transparent),
            start = Offset(center - reach, 0f),
            end = Offset(center + reach, size.width * 0.18f),
        ),
    )
}

@Composable
fun Skeleton(modifier: Modifier = Modifier) {
    val colors = Kiiro.colors
    val phase = loop(1_400)
    Spacer(modifier.clip(Corner).shimmer(colors.sunken, colors.surface) { phase.value })
}

@Composable
fun Loading(modifier: Modifier = Modifier) = Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
    repeat(3) { Skeleton(Modifier.fillMaxWidth().height(64.dp)) }
}

val LocalLocked = compositionLocalOf { false }

@Composable
fun Sheet(title: String, onClose: () -> Unit, scrollable: Boolean = true, swipeable: Boolean = true, content: @Composable ColumnScope.() -> Unit) {
    val locked = LocalLocked.current
    var opened by remember { mutableStateOf(!locked) }
    LaunchedEffect(locked) { if (!locked) opened = true }
    if (opened) SheetWindow(title, onClose, scrollable, swipeable, content)
}

@Composable
private fun SheetWindow(title: String, onClose: () -> Unit, scrollable: Boolean, swipeable: Boolean, content: @Composable ColumnScope.() -> Unit) = Dialog(
    onDismissRequest = onClose,
    properties = DialogProperties(dismissOnClickOutside = false, usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
) {
    val view = LocalView.current
    LaunchedEffect(view) {
        val window = (view.parent as? DialogWindowProvider)?.window ?: return@LaunchedEffect
        window.setDimAmount(0.45f)
        window.setWindowAnimations(R.style.SheetMotion)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            window.addFlags(WindowManager.LayoutParams.FLAG_BLUR_BEHIND)
            window.attributes = window.attributes.apply { blurBehindRadius = (6 * view.resources.displayMetrics.density).toInt() }
        }
    }
    val shown = remember { Animatable(0f) }
    LaunchedEffect(Unit) { shown.animateTo(1f, Motion.smooth()) }
    val close by rememberUpdatedState(onClose)
    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    val pull = remember { SheetPull(scope, swipeable, density) { close() } }
    val colors = Kiiro.colors
    val maxHeight = LocalWindowInfo.current.containerDpSize.height * 0.92f
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        Column(
            Modifier
                .graphicsLayer { translationY = size.height * (1 - shown.value) + pull.offset }
                .widthIn(max = 640.dp)
                .fillMaxWidth()
                .heightIn(max = maxHeight)
                .drawBehind { drawRect(colors.surface, Offset(0f, size.height), Size(size.width, 96.dp.toPx())) }
                .clip(RoundedCornerShape(topStart = 2.dp, topEnd = 2.dp))
                .background(colors.surface)
                .navigationBarsPadding()
                .imePadding()
                .draggable(rememberDraggableState(pull::drag), Orientation.Vertical, onDragStopped = { pull.release(it) })
                .nestedScroll(pull),
        ) {
            Row(Modifier.padding(start = 20.dp, top = 8.dp, end = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(title, Modifier.weight(1f), Kiiro.type.lg, weight = Typography.Bold, maxLines = 1)
                IconButton(R.drawable.icon_x, "關閉", onClose)
            }
            Divider()
            val body = if (scrollable) Modifier.verticalScroll(rememberScrollState()) else Modifier
            Column(body.padding(20.dp), Arrangement.spacedBy(20.dp), content = content)
        }
    }
}

@Composable
fun FormSheet(
    title: String,
    submit: String,
    onSubmit: () -> Unit,
    onClose: () -> Unit,
    busy: Boolean = false,
    enabled: Boolean = true,
    error: String? = null,
    danger: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) = Sheet(title, onClose, swipeable = false) {
    content()
    ErrorNote(error)
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp, Alignment.End)) {
        Button("取消", onClose)
        Button(submit, onSubmit, kind = if (danger) ButtonKind.Danger else ButtonKind.Primary, enabled = enabled, busy = busy)
    }
}
