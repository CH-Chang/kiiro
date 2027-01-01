package app.kiiro.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import app.kiiro.domain.addDays
import app.kiiro.domain.daysInMonth
import app.kiiro.domain.monthKey
import app.kiiro.domain.todayInTaipei
import app.kiiro.domain.weekdayOf

private val ListHeight = 320.dp

private class NearAnchor(private val gap: Int, private val margin: Int) : PopupPositionProvider {
    var opensUpward by mutableStateOf(false)
        private set

    override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
        val x = anchorBounds.left.coerceIn(margin, (windowSize.width - popupContentSize.width - margin).coerceAtLeast(margin))
        val below = anchorBounds.bottom + gap
        val above = anchorBounds.top - gap - popupContentSize.height
        val fitsBelow = below + popupContentSize.height + margin <= windowSize.height
        opensUpward = !fitsBelow && above >= margin
        return IntOffset(x, if (opensUpward) above else below)
    }
}

@Composable
private fun Popover(open: Boolean, onDismiss: () -> Unit, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val colors = Kiiro.colors
    val density = LocalDensity.current
    val position = with(density) { remember { NearAnchor(6.dp.roundToPx(), 8.dp.roundToPx()) } }
    val shown = remember { Animatable(0f) }
    var present by remember { mutableStateOf(false) }
    LaunchedEffect(open) {
        if (open) {
            present = true
            shown.animateTo(1f, Motion.bouncy())
        } else {
            shown.animateTo(0f, tween(130))
            present = false
        }
    }
    if (!open && !present) return
    Popup(position, onDismiss, PopupProperties(focusable = open)) {
        Box(
            Modifier
                .graphicsLayer {
                    alpha = shown.value.coerceIn(0f, 1f)
                    translationY = -6.dp.toPx() * (1 - shown.value)
                    scaleY = 0.9f + 0.1f * shown.value
                    transformOrigin = TransformOrigin(0.5f, if (position.opensUpward) 1f else 0f)
                }
                .shadow(16.dp, Corner)
                .background(colors.surface)
                .border(1.dp, colors.line, Corner)
                .then(modifier),
            propagateMinConstraints = true,
        ) {
            content()
        }
    }
}

@Composable
private fun Trigger(
    text: String,
    isEmpty: Boolean,
    open: Boolean,
    icon: Int,
    onClick: () -> Unit,
    modifier: Modifier,
    turns: Boolean,
    leading: (@Composable () -> Unit)? = null,
) {
    val colors = Kiiro.colors
    val rotation by animateFloatAsState(if (open && turns) 180f else 0f, Motion.bouncy(), label = "trigger")
    Row(
        modifier
            .heightIn(min = ControlHeight)
            .clip(Corner)
            .background(colors.ink.copy(alpha = 0.05f))
            .underlined(open)
            .onPress(action = onClick)
            .padding(horizontal = 12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(Modifier.weight(1f, fill = false).padding(end = 8.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
            leading?.invoke()
            Text(text, color = if (isEmpty) colors.muted else Color.Unspecified, maxLines = 1)
        }
        Icon(icon, Modifier.graphicsLayer { rotationZ = rotation }, size = 15.dp, color = colors.muted)
    }
}

@Composable
fun <T> Select(
    options: List<Option<T>>,
    selected: T?,
    onSelect: (T) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "請選擇",
) {
    var open by remember { mutableStateOf(false) }
    var width by remember { mutableIntStateOf(0) }
    val current = options.find { it.value == selected }
    Box(modifier.onSizeChanged { width = it.width }.semantics { label?.let { contentDescription = it } }, propagateMinConstraints = true) {
        Trigger(current?.name ?: placeholder, current == null, open, R.drawable.icon_chevron_down, { open = true }, Modifier, turns = true, leading = current?.icon)
        val density = LocalDensity.current
        val anchorWidth = with(density) { width.toDp() }
        Popover(open, { open = false }, Modifier.widthIn(anchorWidth, maxOf(anchorWidth, 320.dp)).heightIn(max = ListHeight)) {
            val scroll = rememberScrollState(with(density) { (ControlHeight * (options.indexOf(current) + 0.5f) - ListHeight / 2).roundToPx() }.coerceAtLeast(0))
            Column(Modifier.verticalScroll(scroll).width(IntrinsicSize.Max).padding(4.dp)) {
                for (option in options) {
                    SelectRow(option, option.value == selected) {
                        open = false
                        if (option.value != selected) onSelect(option.value)
                    }
                }
            }
        }
    }
}

@Composable
private fun SelectRow(option: Option<*>, selected: Boolean, onClick: () -> Unit) = Row(
    Modifier
        .fillMaxWidth()
        .heightIn(min = ControlHeight)
        .clip(Corner)
        .background(if (selected) Kiiro.colors.sunken else Color.Transparent)
        .onPress(action = onClick)
        .padding(horizontal = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    option.icon?.invoke()
    Text(option.name, Modifier.weight(1f), Kiiro.type.sm, weight = if (selected) FontWeight.Medium else null, maxLines = 1)
    if (selected) Icon(R.drawable.icon_check, size = 14.dp)
}

@Composable
fun <T> SelectInput(label: String, options: List<Option<T>>, selected: T?, onSelect: (T) -> Unit, modifier: Modifier = Modifier, hint: String? = null) =
    Labelled(label, modifier, hint) { Select(options, selected, onSelect, Modifier.fillMaxWidth(), label) }

@Composable
fun DateControl(
    value: String?,
    onChange: (String?) -> Unit,
    modifier: Modifier = Modifier,
    min: String = "",
    max: String = "9999",
    clearable: Boolean = false,
) {
    var open by remember { mutableStateOf(false) }
    Box(modifier.fillMaxWidth(), propagateMinConstraints = true) {
        Trigger(value?.replace("-", " / ") ?: "未設定", value == null, open, R.drawable.icon_calendar_days, { open = true }, Modifier, turns = false)
        Popover(open, { open = false }, Modifier.width(288.dp).padding(12.dp)) {
            MonthGrid(value, min, max, clearable) {
                open = false
                onChange(it)
            }
        }
    }
}

@Composable
fun DateInput(label: String, value: String?, onChange: (String?) -> Unit, modifier: Modifier = Modifier, hint: String? = null, min: String = "", clearable: Boolean = false) =
    Labelled(label, modifier, hint) { DateControl(value, onChange, min = min, clearable = clearable) }

@Composable
private fun MonthGrid(value: String?, min: String, max: String, clearable: Boolean, onChoose: (String?) -> Unit) {
    val today = remember { todayInTaipei() }
    var month by remember { mutableStateOf(monthKey(value ?: today)) }
    val first = "$month-01"
    val (year, number) = month.split('-').map(String::toInt)
    val days = List(daysInMonth(year, number)) { addDays(first, it) }
    val cells = List(weekdayOf(first)) { null } + days
    Column(Modifier.verticalScroll(rememberScrollState())) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(R.drawable.icon_chevron_left, "上個月", { month = shiftMonth(month, -1) }, iconSize = 16.dp)
            Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                Text(monthTitle(month), style = Kiiro.type.sm, weight = FontWeight.Medium)
            }
            IconButton(R.drawable.icon_chevron_right, "下個月", { month = shiftMonth(month, 1) }, iconSize = 16.dp)
        }
        Row(Modifier.padding(top = 4.dp)) {
            for (name in weekdays) Cell { Text(name, style = Kiiro.type.xs, color = Kiiro.colors.muted) }
        }
        for (week in cells.chunked(7)) {
            Row {
                for (day in week) {
                    if (day == null) Cell {} else DayCell(day, day == value, day == today, day in min..max) { onChoose(day) }
                }
                repeat(7 - week.size) { Cell {} }
            }
        }
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), Arrangement.SpaceBetween) {
            if (clearable) Button("清除", { onChoose(null) }, kind = ButtonKind.Quiet) else Spacer(Modifier)
            Button("今天", { onChoose(today) }, kind = ButtonKind.Quiet, enabled = today in min..max)
        }
    }
}

@Composable
private fun RowScope.Cell(modifier: Modifier = Modifier, content: @Composable () -> Unit) =
    Box(Modifier.weight(1f).aspectRatio(1f).then(modifier), contentAlignment = Alignment.Center) { content() }

@Composable
private fun RowScope.DayCell(date: String, selected: Boolean, isToday: Boolean, enabled: Boolean, onClick: () -> Unit) {
    val colors = Kiiro.colors
    Cell(
        Modifier
            .alpha(if (enabled) 1f else 0.3f)
            .padding(1.dp)
            .clip(Corner)
            .background(if (selected) colors.ink else Color.Transparent)
            .onPress(enabled, action = onClick),
    ) {
        Text(
            date.takeLast(2).trimStart('0'),
            style = if (isToday) Kiiro.type.sm.copy(textDecoration = TextDecoration.Underline) else Kiiro.type.sm,
            color = if (selected) colors.paper else colors.ink,
            weight = if (isToday) Typography.Bold else null,
        )
    }
}
