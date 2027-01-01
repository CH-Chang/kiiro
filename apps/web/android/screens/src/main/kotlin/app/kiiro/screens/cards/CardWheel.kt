package app.kiiro.screens.cards

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.awaitHorizontalTouchSlopOrCancellation
import androidx.compose.foundation.gestures.horizontalDrag
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.coerceAtMost
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardSecrets
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.loop
import app.kiiro.design.onPress
import app.kiiro.screens.common.CARD_RATIO
import app.kiiro.screens.common.CardFace
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlinx.coroutines.launch

private const val PAIR_STEP = 0.9f
private const val FLICK_SECONDS = 0.14f
private const val TICKS = 60
private const val MAX_SPEED = 8f
private val settling = spring<Float>(dampingRatio = 0.72f, stiffness = 180f, visibilityThreshold = 0.001f)

@Composable
fun CardWheel(cards: List<Card>, selectedId: String, secrets: Map<String, CardSecrets>, onSelect: (String) -> Unit, onOpen: () -> Unit) {
    val count = cards.size
    val isClosed = count > 2
    val step = if (isClosed) (2 * PI / count).toFloat() else PAIR_STEP
    val selected = cards.indexOfFirst { it.id == selectedId }
    val turn = remember { Animatable(selected - if (count > 1) 1.5f else 0f) }
    var touched by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val currentSelection by rememberUpdatedState(selectedId)
    val select by rememberUpdatedState(onSelect)

    val first = remember { selected }
    var reach by remember { mutableIntStateOf(1) }
    LaunchedEffect(Unit) {
        while (reach * 2 < count) {
            withFrameNanos {}
            reach++
        }
    }

    fun isReached(index: Int): Boolean {
        val distance = abs(index - first)
        return minOf(distance, count - distance) <= reach
    }

    fun lapsTo(index: Int) = if (isClosed) ((turn.targetValue - index) / count).roundToInt() * count + index else index

    suspend fun spinTo(target: Int, velocity: Float = 0f) = turn.animateTo(target.toFloat(), settling, velocity)

    fun settle(target: Int, velocity: Float = 0f) {
        touched = true
        val next = if (isClosed) target else target.coerceIn(0, count - 1)
        scope.launch { spinTo(next, velocity) }
        cards[next.mod(count)].id.takeIf { it != currentSelection }?.let(select)
    }

    LaunchedEffect(selected) { spinTo(lapsTo(selected)) }
    LaunchedEffect(turn) {
        var passed = selected
        snapshotFlow { turn.value.roundToInt() }.collect {
            if (it != passed && touched) haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
            passed = it
        }
    }

    BoxWithConstraints(Modifier.fillMaxWidth().bleed(16.dp).clipToBounds()) {
        val cardWidth = (maxWidth * 0.62f).coerceAtMost(304.dp)
        val radius = (maxWidth * 0.42f).coerceAtMost(430.dp)
        Box(
            Modifier.fillMaxWidth().height(cardWidth / CARD_RATIO + 104.dp).pointerInput(cards) {
                if (count < 2) return@pointerInput
                val perCard = radius.toPx() * minOf(step, PAIR_STEP)
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false)
                    val velocity = VelocityTracker()
                    val start = awaitHorizontalTouchSlopOrCancellation(down.id) { change, _ -> change.consume() } ?: return@awaitEachGesture
                    touched = true
                    horizontalDrag(start.id) { change ->
                        val moved = change.position.x - change.previousPosition.x
                        velocity.addPosition(change.uptimeMillis, change.position)
                        change.consume()
                        scope.launch { turn.snapTo(turn.value - moved / perCard) }
                    }
                    val speed = -velocity.calculateVelocity().x / perCard
                    settle((turn.value + (speed * FLICK_SECONDS).coerceIn(-1f, 1f)).roundToInt(), speed.coerceIn(-MAX_SPEED, MAX_SPEED))
                }
            },
        ) {
            Track(Modifier.align(Alignment.TopCenter).offset(y = cardWidth / CARD_RATIO - 40.dp).fillMaxWidth(0.84f).height(112.dp)) { -turn.value * step }
            cards.forEachIndexed { index, card ->
                if (isReached(index)) key(card.id) {
                    WheelCard(
                        card = card,
                        secret = secrets[card.id],
                        isSelected = card.id == selectedId,
                        radius = radius,
                        angle = {
                            val offset = index - turn.value
                            (if (isClosed) (offset + count / 2f).mod(count.toFloat()) - count / 2f else offset) * step
                        },
                        modifier = Modifier.align(Alignment.TopCenter).padding(top = 56.dp).width(cardWidth),
                    ) {
                        if (card.id == selectedId) onOpen() else settle(lapsTo(index))
                    }
                }
            }
            Spacer(Modifier.align(Alignment.BottomCenter).padding(bottom = 4.dp).size(40.dp, 4.dp).background(Kiiro.colors.marker))
        }
    }
}

@Composable
private fun WheelCard(
    card: Card,
    secret: CardSecrets?,
    isSelected: Boolean,
    radius: Dp,
    angle: () -> Float,
    modifier: Modifier,
    onClick: () -> Unit,
) {
    val paper = Kiiro.colors.paper
    val order by remember(card.id) { derivedStateOf { (50 * (1 + cos(angle()))).roundToInt() } }
    val hover = if (isSelected) loop(5_500, delay = 1_500) else null
    Box(
        modifier
            .zIndex(order.toFloat())
            .graphicsLayer {
                val depth = (1 - cos(angle())) / 2
                val side = sin(angle())
                val wave = hover?.value?.let { Motion.EaseInOut.transform(if (it < 0.5f) it * 2 else 2 - it * 2) } ?: 0f
                translationX = side * radius.toPx()
                translationY = depth * -52.dp.toPx() - wave * 7.dp.toPx()
                cameraDistance = 12f
                rotationY = side * -34
                rotationZ = wave * 0.6f
                scaleX = 1 - depth * 0.52f
                scaleY = scaleX
            }
            .semantics { contentDescription = if (isSelected) "編輯 ${card.label}" else card.label }
            .onPress(ripples = false, action = onClick),
    ) {
        CardFace(card.bankName, card.name, card.imageUrl, card.catalogId, lastFour = secret?.lastFour) {
            if (isSelected) Gleam()
            Spacer(Modifier.fillMaxSize().drawBehind { drawRect(paper, alpha = (1 - cos(angle())) / 2 * 0.75f) })
        }
    }
}

@Composable
private fun Gleam() {
    val phase = loop(7_000, delay = 2_500)
    Spacer(
        Modifier.fillMaxSize().drawBehind {
            val progress = phase.value / 0.3f
            if (progress >= 1f) return@drawBehind
            val middle = size.width * (-0.4f + 1.8f * progress)
            val reach = size.width * 0.2f
            drawRect(
                Brush.linearGradient(
                    listOf(Color.Transparent, Color.White.copy(alpha = 0.5f), Color.Transparent),
                    Offset(middle - reach, 0f),
                    Offset(middle + reach, size.width * 0.14f),
                ),
            )
        },
    )
}

@Composable
private fun Track(modifier: Modifier, angle: () -> Float) {
    val ink = Kiiro.colors.ink
    val drift = loop(160_000)
    Canvas(modifier) {
        val radius = size.width / 2
        val tilt = 0.174f
        val turned = angle() + drift.value * 2 * PI.toFloat()
        repeat(TICKS) { index ->
            val direction = turned + index * 2 * PI.toFloat() / TICKS
            val point = Offset(cos(direction), sin(direction) * tilt)
            drawLine(ink, center + point * (radius * 0.885f), center + point * radius, 1.5.dp.toPx(), alpha = 0.5f)
        }
    }
}

private fun Modifier.bleed(margin: Dp) = layout { measurable, constraints ->
    val extra = margin.roundToPx() * 2
    val width = constraints.maxWidth + extra
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(constraints.maxWidth, placeable.height) { placeable.place(-extra / 2, 0) }
}
