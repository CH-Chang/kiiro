package app.kiiro.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.InfiniteRepeatableSpec
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.StartOffsetType
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlinx.coroutines.flow.collectLatest

object Motion {
    val Glide = CubicBezierEasing(0.22f, 1f, 0.36f, 1f)
    val EaseInOut = CubicBezierEasing(0.42f, 0f, 0.58f, 1f)
    val Spring = linearStops(0f to 0f, 0.09f to 0.36f, 0.19f to 0.78f, 0.29f to 1.02f, 0.37f to 1.08f, 0.48f to 1.05f, 0.66f to 0.99f, 1f to 1f)
}

private fun linearStops(vararg stops: Pair<Float, Float>) = Easing { fraction ->
    val next = stops.indexOfFirst { it.first >= fraction }.coerceAtLeast(1)
    val (start, from) = stops[next - 1]
    val (end, to) = stops[next]
    from + (to - from) * ((fraction - start) / (end - start)).coerceIn(0f, 1f)
}

@Composable
fun loop(duration: Int, delay: Int = 0, easing: Easing = LinearEasing, mode: RepeatMode = RepeatMode.Restart): State<Float> {
    if (!LocalIdleMotion.current) return remember { mutableFloatStateOf(0f) }
    val spec: InfiniteRepeatableSpec<Float> = infiniteRepeatable(
        animation = tween(duration, easing = easing),
        repeatMode = mode,
        initialStartOffset = StartOffset(abs(delay), if (delay < 0) StartOffsetType.FastForward else StartOffsetType.Delay),
    )
    return rememberInfiniteTransition(label = "loop").animateFloat(0f, 1f, spec, label = "loop")
}

@Composable
fun entrance(duration: Int, delay: Int = 0, easing: Easing = Motion.Glide, key: Any? = Unit): Animatable<Float, *> {
    val progress = remember(key) { Animatable(0f) }
    LaunchedEffect(key) { progress.animateTo(1f, tween(duration, delay, easing)) }
    return progress
}

fun Modifier.press(interaction: InteractionSource) = composed {
    val scale = remember { Animatable(1f) }
    LaunchedEffect(interaction) {
        interaction.interactions.collectLatest { event ->
            when (event) {
                is PressInteraction.Press -> scale.animateTo(0.94f, tween(80))
                is PressInteraction.Release, is PressInteraction.Cancel -> {
                    if (scale.value > 0.97f) scale.animateTo(0.94f, tween(60))
                    scale.animateTo(1f, tween(450, easing = Motion.Spring))
                }
            }
        }
    }
    graphicsLayer {
        scaleX = scale.value
        scaleY = scale.value
    }
}

fun Modifier.rise(index: Int) = composed {
    val progress = entrance(duration = 520, delay = index.coerceAtMost(5) * 45)
    graphicsLayer {
        alpha = progress.value.coerceIn(0f, 1f)
        translationY = (1 - progress.value) * 18.dp.toPx()
    }
}

fun Modifier.growWidth() = composed {
    val progress = entrance(duration = 900, delay = 200)
    graphicsLayer {
        transformOrigin = TransformOrigin(0f, 0.5f)
        scaleX = progress.value
    }
}

fun Modifier.marked() = composed {
    val colors = Kiiro.colors
    val progress = entrance(duration = 700, delay = 150)
    drawBehind {
        if (colors.isDark) return@drawBehind
        drawRect(
            color = colors.marker,
            topLeft = Offset(0f, size.height * 0.48f),
            size = Size(size.width * progress.value, size.height * 0.44f),
        )
    }
}
