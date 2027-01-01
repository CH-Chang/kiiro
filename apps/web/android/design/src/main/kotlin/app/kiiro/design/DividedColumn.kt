package app.kiiro.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier

@Composable
fun <T> DividedColumn(items: List<T>, modifier: Modifier = Modifier, row: @Composable (T) -> Unit) = Column(modifier.fillMaxWidth()) {
    items.forEachIndexed { index, item ->
        if (index > 0) Divider()
        Box(Modifier.rise(index)) { row(item) }
    }
}

@Composable
fun <T> DividedColumn(items: List<T>, keyOf: (T) -> Any, modifier: Modifier = Modifier, row: @Composable (T) -> Unit) {
    val slots = remember { Slots<T>() }
    Column(modifier.fillMaxWidth()) {
        slots.update(items, keyOf).forEachIndexed { index, slot ->
            key(slot.key) {
                AnimatedVisibility(slot.visibility, enter = expanding, exit = collapsing) {
                    Column {
                        if (index > 0) Divider()
                        Box(Modifier.rise(index)) { row(slot.item) }
                    }
                }
            }
        }
    }
}

internal class Slot<T>(val key: Any, var item: T, visible: Boolean) {
    val visibility = MutableTransitionState(visible)
    val isGone get() = visibility.isIdle && !visibility.currentState
}

internal class Slots<T> {
    private var slots: List<Slot<T>>? = null

    fun update(items: List<T>, keyOf: (T) -> Any): List<Slot<T>> {
        val previous = slots.orEmpty()
        val known = previous.associateBy { it.key }
        val isFirst = slots == null
        val next = items.distinctBy(keyOf).mapTo(mutableListOf()) { item ->
            val slot = known[keyOf(item)] ?: Slot(keyOf(item), item, isFirst)
            slot.item = item
            slot.visibility.targetState = true
            slot
        }
        val kept = next.mapTo(mutableSetOf()) { it.key }
        previous.forEachIndexed { index, slot ->
            if (slot.key in kept) return@forEachIndexed
            slot.visibility.targetState = false
            if (slot.isGone) return@forEachIndexed
            val before = previous.take(index).lastOrNull { it in next }
            next.add(next.indexOf(before) + 1, slot)
        }
        slots = next
        return next
    }
}
