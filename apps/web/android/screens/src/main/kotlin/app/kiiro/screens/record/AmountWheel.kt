package app.kiiro.screens.record

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.snapping.rememberSnapFlingBehavior
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.design.onPress

private val places = listOf("元", "十", "百", "千", "萬", "十萬", "百萬", "千萬", "億")
private val rowHeight = 40.dp
private const val FEWEST = 5

@Composable
fun AmountWheel(amount: String, onChange: (String) -> Unit) {
    val length = (amount.toDoubleOrNull() ?: 0.0).toLong().toString().length
    val current by rememberUpdatedState(amount)
    Row(Modifier.padding(top = 12.dp).widthIn(max = 384.dp).fillMaxWidth(), Arrangement.spacedBy(4.dp)) {
        for (place in length.coerceIn(FEWEST, places.size) - 1 downTo 0) {
            key(place) {
                Wheel(places[place], digitAt(amount, place), { onChange(replaceDigit(current, place, it)) }, Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun Wheel(name: String, digit: Int, onPick: (Int) -> Unit, modifier: Modifier) {
    val list = rememberLazyListState(digit)
    val haptics = LocalHapticFeedback.current
    val focus = LocalFocusManager.current
    val half = with(LocalDensity.current) { rowHeight.toPx() / 2 }
    val shown by remember { derivedStateOf { (list.firstVisibleItemIndex + if (list.firstVisibleItemScrollOffset > half) 1 else 0).coerceIn(0, 9) } }
    val target by rememberUpdatedState(digit)
    val pick by rememberUpdatedState(onPick)
    LaunchedEffect(digit) { if (!list.isScrollInProgress && shown != digit) list.scrollToItem(digit) }
    LaunchedEffect(list) {
        snapshotFlow { shown }.collect {
            if (!list.isScrollInProgress || it == target) return@collect
            focus.clearFocus()
            haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
            pick(it)
        }
    }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        LazyColumn(
            Modifier
                .fillMaxWidth()
                .height(rowHeight * 3)
                .background(Kiiro.colors.sunken)
                .semantics {
                    contentDescription = name
                    stateDescription = digit.toString()
                },
            list,
            PaddingValues(vertical = rowHeight),
            flingBehavior = rememberSnapFlingBehavior(list),
        ) {
            items(10, key = { it }) { value ->
                Box(Modifier.fillMaxWidth().height(rowHeight).onPress { onPick(value) }, contentAlignment = Alignment.Center) {
                    val style = Kiiro.type.figure(Kiiro.type.x2l)
                    if (value == digit) Text("$value", style = style)
                    else Text("$value", style = style, color = Kiiro.colors.muted, weight = FontWeight.Medium)
                }
            }
        }
        Text(name, style = Kiiro.type.xs, color = Kiiro.colors.muted)
    }
}
