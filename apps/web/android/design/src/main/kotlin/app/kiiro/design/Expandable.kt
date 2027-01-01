package app.kiiro.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.runtime.Composable

@Composable
fun Expandable(open: Boolean, content: @Composable ColumnScope.() -> Unit) = AnimatedVisibility(
    visible = open,
    enter = expandVertically(tween(320, easing = Motion.Glide)) + fadeIn(tween(220)),
    exit = shrinkVertically(tween(240, easing = Motion.Glide)) + fadeOut(tween(140)),
) {
    Column(content = content)
}
