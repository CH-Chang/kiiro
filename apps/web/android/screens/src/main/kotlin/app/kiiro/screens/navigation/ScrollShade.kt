package app.kiiro.screens.navigation

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex

class PageScroll(private val navigator: Navigator) : NestedScrollConnection {
    private val offsets = mutableStateMapOf<Route, Float>()

    val isScrolled get() = (offsets[navigator.current] ?: 0f) > 1f

    override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
        val route = navigator.current
        offsets[route] = if (available.y > 0) 0f else maxOf((offsets[route] ?: 0f) - consumed.y, 0f)
        return Offset.Zero
    }
}

@Composable
fun Modifier.scrollShade(scroll: PageScroll): Modifier {
    val strength by animateFloatAsState(if (scroll.isScrolled) 0.16f else 0f, tween(300), label = "shade")
    return zIndex(1f).drawWithContent {
        drawContent()
        val height = 12.dp.toPx()
        drawRect(
            Brush.verticalGradient(listOf(Color.Black.copy(alpha = strength), Color.Transparent), size.height, size.height + height),
            Offset(0f, size.height),
            Size(size.width, height),
        )
    }
}
