package app.kiiro.design

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle

@Composable
fun RollingText(text: String, modifier: Modifier = Modifier, style: TextStyle = Kiiro.type.base) = AnimatedContent(
    targetState = text,
    modifier = modifier,
    transitionSpec = {
        (slideInVertically(Motion.bouncy()) { it / 2 } + fadeIn(tween(160))) togetherWith
            (slideOutVertically(Motion.smooth()) { -it / 2 } + fadeOut(tween(110))) using SizeTransform(clip = false)
    },
    label = "roll",
) { Text(it, style = style, maxLines = 1) }
