package app.kiiro.screens.rules

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.awaitHorizontalTouchSlopOrCancellation
import androidx.compose.foundation.gestures.horizontalDrag
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.model.PlanSwitch
import app.kiiro.design.Choice
import app.kiiro.design.Corner
import app.kiiro.design.ErrorNote
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Option
import app.kiiro.design.Palette
import app.kiiro.design.Panel
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.formatDay
import app.kiiro.design.monthRange
import app.kiiro.design.monthTitle
import app.kiiro.design.onPress
import app.kiiro.design.shiftMonth
import app.kiiro.design.weekdays
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.activePlan
import app.kiiro.domain.addDays
import app.kiiro.domain.monthKey
import app.kiiro.domain.todayInTaipei
import app.kiiro.domain.weekdayOf
import app.kiiro.screens.cards.CardsViewModel
import app.kiiro.screens.login.sideMarked

private val dayHeight = 44.dp
private val dayGap = 4.dp

private data class PlanFill(val background: Color, val foreground: Color, val striped: Boolean = false)

private fun fillsOf(colors: Palette) = listOf(
    PlanFill(colors.marker, colors.onMarker),
    PlanFill(colors.ink, colors.paper),
    PlanFill(colors.ink.copy(alpha = 0.15f), colors.ink),
    PlanFill(colors.marker.copy(alpha = 0.35f), colors.ink),
    PlanFill(colors.ink.copy(alpha = 0.55f), colors.paper),
    PlanFill(colors.ink.copy(alpha = 0.22f), colors.ink, striped = true),
)

private fun Modifier.filled(fill: PlanFill?) = drawBehind {
    fill ?: return@drawBehind
    if (!fill.striped) {
        drawRect(fill.background)
        return@drawBehind
    }
    clipRect {
        val step = 11.dp.toPx()
        var x = -size.height
        while (x < size.width) {
            drawLine(fill.background, Offset(x, size.height), Offset(x + size.height, 0f), 3.dp.toPx())
            x += step
        }
    }
}

@Composable
fun PlanChoice(card: Card, model: CardsViewModel) {
    val plans = remember(card.rules) { card.rules.mapNotNull { it.planId }.distinct() }
    val changing = remember { model.action() }
    val today = remember { todayInTaipei() }
    var month by remember { mutableStateOf(monthKey(today)) }
    var pending by remember(card) { mutableStateOf<List<PlanSwitch>?>(null) }
    if (plans.isEmpty()) return
    val switches = pending.takeIf { changing.busy } ?: card.planSwitches
    val change = { next: List<PlanSwitch>, from: String ->
        pending = next
        changing.run<Unit> { model.changePlans(card, next, from) }
    }
    Panel(
        "切換方案",
        action = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(Icons.icon_chevron_left, "上個月的方案", { month = shiftMonth(month, -1) }, iconSize = 18.dp)
                Text(monthTitle(month), style = Kiiro.type.sm)
                IconButton(Icons.icon_chevron_right, "下個月的方案", { month = shiftMonth(month, 1) }, iconSize = 18.dp)
            }
        },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (switches.isEmpty()) Text("選擇方案後,才會計算方案的回饋。", Modifier.sideMarked(true).padding(start = 16.dp), style = Kiiro.type.sm)
            if (card.planPolicy == PlanPolicy.Daily) {
                PlanCalendar(plans, switches, month, today, !changing.busy, change)
            } else {
                val active = remember(card, month) { card.rewards.activePlan("$month-01") }
                val shown = pending.takeIf { changing.busy }?.let { planOn(it, monthRange(month).to) } ?: active
                Choice(plans.map { Option<String?>(it, it) }, shown, { plan ->
                    if (plan != null && plan != shown && !changing.busy) change(setMonthPlan(card.planSwitches, plan, month), "$month-01")
                })
            }
            ErrorNote(changing.error)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PlanBrushes(plans: List<String>, brush: String, fills: List<PlanFill>, onPick: (String) -> Unit) =
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        plans.forEachIndexed { index, plan ->
            val isSelected = plan == brush
            val colors = Kiiro.colors
            Row(
                Modifier
                    .heightIn(min = 44.dp)
                    .border(if (isSelected) 2.dp else 1.dp, if (isSelected) colors.ink else colors.line, Corner)
                    .onPress { onPick(plan) }
                    .padding(horizontal = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Spacer(Modifier.size(16.dp).filled(fills[index % fills.size]).border(1.dp, colors.ink.copy(alpha = 0.2f)))
                Text(plan, style = Kiiro.type.sm, weight = if (isSelected) Typography.Bold else null)
            }
        }
    }

@Composable
private fun PlanCalendar(
    plans: List<String>,
    switches: List<PlanSwitch>,
    month: String,
    today: String,
    enabled: Boolean,
    onChange: (List<PlanSwitch>, String) -> Unit,
) {
    val colors = Kiiro.colors
    val fills = remember(colors) { fillsOf(colors) }
    var brush by remember { mutableStateOf(plans.find { it != planOn(switches, today) } ?: plans[0]) }
    var range by remember(month) { mutableStateOf<Pair<String, String>?>(null) }
    val (first, last) = monthRange(month)
    val offset = weekdayOf(first)
    val count = last.takeLast(2).toInt()
    val ordered = range?.let { (start, end) -> minOf(start, end) to maxOf(start, end) }
    val shown = ordered?.takeIf { it.first != it.second }?.let { (from, to) -> paintPlan(switches, brush, from, to) } ?: switches
    val currentSwitches by rememberUpdatedState(switches)
    val currentBrush by rememberUpdatedState(brush)
    val change by rememberUpdatedState(onChange)

    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        PlanBrushes(plans, brush, fills) { brush = it }
        Column {
            Row(Modifier.padding(bottom = 4.dp)) {
                for (name in weekdays) {
                    Box(Modifier.weight(1f), contentAlignment = Alignment.Center) { Text(name, style = Kiiro.type.xs, color = colors.muted) }
                }
            }
            Column(
                Modifier.fillMaxWidth().pointerInput(month, enabled) {
                    if (!enabled) return@pointerInput
                    val dayAt = { position: Offset ->
                        val column = (position.x / (size.width / 7f)).toInt().coerceIn(0, 6)
                        val row = (position.y / (dayHeight + dayGap).toPx()).toInt().coerceAtLeast(0)
                        addDays(first, (row * 7 + column - offset).coerceIn(0, count - 1))
                    }
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        val start = dayAt(down.position)
                        val drag = awaitHorizontalTouchSlopOrCancellation(down.id) { change, _ -> change.consume() } ?: return@awaitEachGesture
                        range = start to dayAt(drag.position)
                        val finished = horizontalDrag(drag.id) {
                            it.consume()
                            range = start to dayAt(it.position)
                        }
                        val (from, to) = range?.let { (begin, end) -> minOf(begin, end) to maxOf(begin, end) } ?: return@awaitEachGesture
                        range = null
                        if (finished && from != to) change(paintPlan(currentSwitches, currentBrush, from, to), from)
                    }
                },
                Arrangement.spacedBy(dayGap),
            ) {
                for (week in 0..(offset + count - 1) / 7) {
                    Row {
                        for (column in 0..6) {
                            val index = week * 7 + column - offset
                            if (index !in 0 until count) {
                                Spacer(Modifier.weight(1f).height(dayHeight))
                                continue
                            }
                            val day = addDays(first, index)
                            val plan = planOn(shown, day)
                            val fill = plan?.let { fills[plans.indexOf(it).coerceAtLeast(0) % fills.size] }
                            Box(
                                Modifier
                                    .weight(1f)
                                    .height(dayHeight)
                                    .filled(fill)
                                    .semantics { contentDescription = "${formatDay(day)} ${plan ?: "還沒選方案"}" }
                                    .onPress(enabled) { onChange(startPlan(switches, brush, day), day) },
                                contentAlignment = Alignment.Center,
                            ) {
                                val figure = Kiiro.type.figure(Kiiro.type.base)
                                Text(
                                    "${index + 1}",
                                    style = if (day == today) figure.copy(textDecoration = TextDecoration.Underline) else figure,
                                    color = fill?.foreground ?: colors.muted,
                                )
                            }
                        }
                    }
                }
            }
        }
        Text("先選方案,再到日期上左右拖曳,只改那段期間;點一天則從那天起改用。", style = Kiiro.type.xs, color = colors.muted)
    }
}
