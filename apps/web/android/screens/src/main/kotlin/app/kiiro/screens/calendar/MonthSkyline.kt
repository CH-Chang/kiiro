package app.kiiro.screens.calendar

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.Text
import app.kiiro.design.entrance
import app.kiiro.design.formatAmount
import app.kiiro.design.formatCompact
import app.kiiro.design.formatDay
import app.kiiro.design.loop
import app.kiiro.design.monthRange
import app.kiiro.design.weekdays
import app.kiiro.domain.addDays
import app.kiiro.domain.todayInTaipei
import app.kiiro.domain.weekdayOf

private val dayWidth = 44.dp
private val chartHeight = 176.dp
private const val TALLEST = 0.86f

@Composable
fun MonthSkyline(summary: MonthSummary, selected: String, onSelect: (String) -> Unit) {
    val dates = remember(summary.month) {
        val (from, to) = monthRange(summary.month)
        List(to.takeLast(2).toInt()) { addDays(from, it) }
    }
    val today = remember { todayInTaipei() }
    val highest = remember(summary) { summary.days.values.maxOfOrNull { it.net }?.coerceAtLeast(1.0) ?: 1.0 }
    val scroll = rememberScrollState()
    Column {
        BoxWithConstraints {
            val offset = with(LocalDensity.current) { (dayWidth * (dates.indexOf(selected) + 0.5f) - maxWidth / 2).roundToPx() }
            LaunchedEffect(offset, scroll.maxValue) { scroll.animateScrollTo(offset.coerceIn(0, scroll.maxValue)) }
            Row(Modifier.horizontalScroll(scroll)) {
                dates.forEachIndexed { index, date ->
                    Day(date, index, summary.days[date], highest, summary.showsRewards, date == selected, date == today) { onSelect(date) }
                }
            }
        }
        Legend(summary.showsRewards)
    }
}

@Composable
private fun Day(
    date: String,
    index: Int,
    day: DayTotal?,
    highest: Double,
    showsRewards: Boolean,
    selected: Boolean,
    isToday: Boolean,
    onSelect: () -> Unit,
) {
    val colors = Kiiro.colors
    val weekday = weekdayOf(date)
    val isWeekend = weekday % 6 == 0
    val highlight by animateFloatAsState(if (selected) 1f else 0f, tween(400, easing = Motion.Glide), label = "day")
    val description = buildString {
        append(formatDay(date))
        if (day != null) append(",實付 ${formatAmount(day.net)} 元")
        if (day != null && showsRewards) append(",省下 ${formatAmount(day.reward)} 元")
    }
    Column(
        Modifier
            .width(dayWidth)
            .semantics(mergeDescendants = true) { contentDescription = description }
            .selectable(selected, null, indication = null, onClick = onSelect)
            .drawBehind {
                val height = 48.dp.toPx() * highlight
                drawRect(colors.marker, Offset(0f, size.height - height), Size(size.width, height))
            }
            .padding(bottom = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Column(
            Modifier
                .height(chartHeight)
                .fillMaxWidth()
                .drawBehind {
                    val line = 1.dp.toPx()
                    if (weekday == 0) drawRect(colors.line, size = Size(line, size.height))
                    drawRect(colors.ink, Offset(0f, size.height - line), Size(size.width, line))
                }
                .padding(top = 4.dp),
            Arrangement.Bottom,
            Alignment.CenterHorizontally,
        ) {
            if (day != null) Bar(day, index, highest, showsRewards, selected)
        }
        val foreground = when {
            selected -> colors.onMarker
            isWeekend -> colors.danger
            else -> Color.Unspecified
        }
        val figure = Kiiro.type.figure(Kiiro.type.base)
        Text(
            "${index + 1}",
            Modifier.padding(top = 4.dp),
            if (isToday) figure.copy(textDecoration = TextDecoration.Underline) else figure,
            foreground,
        )
        Text(weekdays[weekday], style = Kiiro.type.xs, color = if (selected || isWeekend) foreground else colors.muted)
    }
}

@Composable
private fun Bar(day: DayTotal, index: Int, highest: Double, showsRewards: Boolean, selected: Boolean) {
    val colors = Kiiro.colors
    val width by animateDpAsState(if (selected) 28.dp else 26.dp, tween(300), label = "bar")
    val grown = entrance(duration = 600, delay = index * 14)
    val ripple = loop(8_000, delay = 3_000 + index * 55)
    Text(formatCompact(day.net), style = Kiiro.type.figure(Kiiro.type.xs), maxLines = 1)
    Box(
        Modifier
            .graphicsLayer {
                transformOrigin = TransformOrigin(0.5f, 1f)
                scaleY = grown.value
                val wave = ripple.value / 0.08f
                translationY = if (wave < 1f) -6.dp.toPx() * (if (wave < 0.5f) wave * 2 else 2 - wave * 2) else 0f
            }
            .width(width)
            .height((chartHeight - 20.dp) * (day.net / highest).toFloat().coerceIn(0.02f, 1f) * TALLEST)
            .background(colors.ink),
    ) {
        if (showsRewards && day.reward > 0) {
            val share = (day.reward / (day.net + day.reward)).toFloat().coerceIn(0f, 1f)
            Spacer(Modifier.fillMaxWidth().fillMaxHeight(share).heightIn(min = 3.dp).background(colors.marker))
        }
    }
}

@Composable
private fun Legend(showsRewards: Boolean) = Row(
    Modifier.padding(top = 12.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Spacer(Modifier.size(10.dp).background(Kiiro.colors.ink))
    Text("實付", style = Kiiro.type.xs, color = Kiiro.colors.muted)
    if (showsRewards) {
        Spacer(Modifier.padding(start = 12.dp).size(10.dp).background(Kiiro.colors.marker))
        Text("省下的部分", style = Kiiro.type.xs, color = Kiiro.colors.muted)
    }
}
