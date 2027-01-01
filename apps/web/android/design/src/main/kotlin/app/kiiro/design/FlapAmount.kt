package app.kiiro.design

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle

private val flapEasing = CubicBezierEasing(0.3f, 0f, 0.3f, 1f)

private fun flapAngle(progress: Float) = when {
    progress < 0.6f -> -92f + 110f * flapEasing.transform(progress / 0.6f)
    else -> 18f * (1 - flapEasing.transform((progress - 0.6f) / 0.4f))
}

private fun refreshAngle(phase: Float) = when {
    phase > 0.05f -> 0f
    phase < 0.025f -> -88f * Motion.EaseInOut.transform(phase / 0.025f)
    else -> -88f * (1 - Motion.EaseInOut.transform((phase - 0.025f) / 0.025f))
}

@Composable
fun FlapAmount(value: Double, style: TextStyle = Kiiro.type.x3l) {
    val text = formatAmount(value)
    Row(Modifier.clearAndSetSemantics { contentDescription = text }) {
        text.forEachIndexed { index, character ->
            key(text.length - index, character) { Flap(character, index, style) }
        }
    }
}

@Composable
private fun Flap(character: Char, index: Int, style: TextStyle) {
    val figure = Kiiro.type.figure(style)
    if (!character.isDigit()) {
        Text(character.toString(), style = figure)
        return
    }
    val ink = Kiiro.colors.ink
    val em = with(LocalDensity.current) { style.fontSize.toDp() }
    val turned = entrance(duration = 420, delay = index * 45, easing = LinearEasing)
    val idle = loop(13_000, delay = 5_000 + index * 120)
    Box(
        Modifier
            .graphicsLayer {
                cameraDistance = 5f
                rotationX = if (turned.value < 1f) -flapAngle(turned.value) else -refreshAngle(idle.value)
            }
            .drawBehind {
                drawRect(ink, size = Size(size.width, size.height * 0.49f), alpha = 0.09f)
                drawRect(ink, Offset(0f, size.height * 0.52f), Size(size.width, size.height * 0.48f), alpha = 0.05f)
            }
            .defaultMinSize(minWidth = em * 0.6f)
            .padding(horizontal = em * 0.06f),
        contentAlignment = Alignment.Center,
    ) {
        Text(character.toString(), style = figure)
    }
}
