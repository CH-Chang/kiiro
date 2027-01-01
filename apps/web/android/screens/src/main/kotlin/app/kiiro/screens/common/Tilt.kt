package app.kiiro.screens.common

import android.animation.ValueAnimator
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kiiro.design.Kiiro
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

private const val GLOSS = 0.55f
private val sky = Color(0xFF78DCFF)

class Touch {
    var point by mutableStateOf<Offset?>(null)
}

class Tilt(val touch: Touch, x: State<Float>, y: State<Float>, glow: State<Float>) {
    val x by x
    val y by y
    val glow by glow
}

@Composable
fun rememberTilt(): Tilt {
    val touch = remember { Touch() }
    val point = touch.point
    val turning = if (point == null) spring<Float>(dampingRatio = 0.42f, stiffness = 160f) else spring(stiffness = 900f)
    val x = animateFloatAsState(point?.x ?: 0f, turning, label = "tilt")
    val y = animateFloatAsState(point?.y ?: 0f, turning, label = "tilt")
    val glow = animateFloatAsState(if (point == null) 0f else 1f, tween(400), label = "glow")
    return remember(touch, x, y, glow) { Tilt(touch, x, y, glow) }
}

fun Modifier.tilted(tilt: Tilt, elevation: Dp, outline: Shape?) = pointerInput(tilt) {
    if (!ValueAnimator.areAnimatorsEnabled()) return@pointerInput
    val locate = { position: Offset ->
        Offset((position.x / size.width * 2 - 1).coerceIn(-1f, 1f), (position.y / size.height * 2 - 1).coerceIn(-1f, 1f))
    }
    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false)
        try {
            tilt.touch.point = locate(down.position)
            while (true) {
                val change = awaitPointerEvent(PointerEventPass.Final).changes.find { it.id == down.id } ?: break
                if (!change.pressed || (change.isConsumed && change.position != change.previousPosition)) break
                tilt.touch.point = locate(change.position)
            }
        } finally {
            tilt.touch.point = null
        }
    }
}.graphicsLayer {
    cameraDistance = 12f
    rotationX = tilt.y * -11
    rotationY = tilt.x * 13
    scaleX = 1 + tilt.glow * 0.025f
    scaleY = scaleX
    if (outline != null) {
        shadowElevation = (elevation + 14.dp * tilt.glow).toPx()
        shape = outline
        clip = true
    }
}

@Composable
fun BoxScope.Gloss(tilt: Tilt) {
    val marker = Kiiro.colors.marker
    Spacer(
        Modifier.matchParentSize().drawBehind {
            val strength = tilt.glow * GLOSS
            if (strength <= 0f) return@drawBehind
            val light = Offset(size.width * (1 + tilt.x) / 2, size.height * (1 + tilt.y) / 2)
            val reach = hypot(maxOf(light.x, size.width - light.x), maxOf(light.y, size.height - light.y))
            val angle = (115 + tilt.x * 40) * PI.toFloat() / 180
            val direction = Offset(sin(angle), -cos(angle))
            val half = direction * ((abs(size.width * direction.x) + abs(size.height * direction.y)) / 2)
            val band = Brush.linearGradient(
                0.35f to marker.copy(alpha = 0f),
                0.48f to marker.copy(alpha = 0.4f),
                0.56f to sky.copy(alpha = 0.3f),
                0.68f to sky.copy(alpha = 0f),
                start = center - half,
                end = center + half,
            )
            val spot = Brush.radialGradient(0f to Color.White.copy(alpha = 0.55f), 0.45f to Color.White.copy(alpha = 0f), center = light, radius = reach)
            drawRect(band, alpha = strength, blendMode = BlendMode.Hardlight)
            drawRect(spot, alpha = strength, blendMode = BlendMode.Hardlight)
        },
    )
}
