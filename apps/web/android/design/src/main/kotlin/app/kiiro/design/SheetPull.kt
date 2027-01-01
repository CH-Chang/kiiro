package app.kiiro.design

import androidx.compose.animation.core.animate
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

private const val RESISTANCE = 0.3f

internal class SheetPull(private val scope: CoroutineScope, private val swipeable: Boolean, density: Density, private val onClose: () -> Unit) :
    NestedScrollConnection {
    private val distance = with(density) { 120.dp.toPx() }
    private val speed = with(density) { 900.dp.toPx() }
    private var settling: Job? = null

    var offset by mutableFloatStateOf(0f)
        private set

    fun drag(delta: Float) {
        settling?.cancel()
        offset = (offset + if (swipeable || delta < 0) delta else delta * RESISTANCE).coerceAtLeast(0f)
    }

    fun release(velocity: Float) {
        if (swipeable && offset > 0 && (offset > distance || velocity > speed)) onClose()
        settling?.cancel()
        settling = scope.launch {
            animate(offset, 0f, if (swipeable) velocity else velocity * RESISTANCE, Motion.bouncy()) { value, _ -> offset = value }
        }
    }

    override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
        if (available.y >= 0 || offset <= 0 || source != NestedScrollSource.UserInput) return Offset.Zero
        val used = available.y.coerceAtLeast(-offset)
        drag(used)
        return Offset(0f, used)
    }

    override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
        if (available.y <= 0 || source != NestedScrollSource.UserInput) return Offset.Zero
        drag(available.y)
        return Offset(0f, available.y)
    }

    override suspend fun onPreFling(available: Velocity): Velocity {
        if (offset <= 0) return Velocity.Zero
        release(available.y)
        return available
    }
}
