package app.kiiro.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.VisibilityThreshold
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.IntSize

private val resizing = spring(dampingRatio = 0.86f, stiffness = 420f, visibilityThreshold = IntSize.VisibilityThreshold)
internal val expanding = expandVertically(resizing) + fadeIn(tween(220))
internal val collapsing = shrinkVertically(resizing) + fadeOut(tween(140))

@Composable
fun Expandable(open: Boolean, content: @Composable ColumnScope.() -> Unit) = AnimatedVisibility(open, enter = expanding, exit = collapsing) {
    Column(content = content)
}
