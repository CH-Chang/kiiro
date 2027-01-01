package app.kiiro.design

import androidx.annotation.DrawableRes
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.takeOrElse
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

val ControlHeight = 44.dp
val Corner = RoundedCornerShape(2.dp)

enum class ButtonKind { Primary, Secondary, Quiet, Danger }

fun Modifier.onPress(enabled: Boolean = true, role: Role = Role.Button, label: String? = null, ripples: Boolean = true, action: () -> Unit) =
    if (!ripples) clickable(null, indication = null, enabled, label, role, onClick = action)
    else composed {
        val interaction = remember { MutableInteractionSource() }
        press(interaction, depth = 0.97f).clickable(interaction, LocalIndication.current, enabled, label, role, onClick = action)
    }

@Composable
fun Button(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    kind: ButtonKind = ButtonKind.Secondary,
    enabled: Boolean = true,
    busy: Boolean = false,
    content: @Composable RowScope.() -> Unit,
) {
    val colors = Kiiro.colors
    val interaction = remember { MutableInteractionSource() }
    val (background, foreground) = when (kind) {
        ButtonKind.Primary -> colors.ink to colors.paper
        ButtonKind.Secondary -> colors.ink.copy(alpha = 0.06f) to colors.ink
        ButtonKind.Quiet -> Color.Transparent to colors.ink
        ButtonKind.Danger -> colors.danger.copy(alpha = 0.1f) to colors.danger
    }
    Box(
        modifier
            .press(interaction)
            .alpha(if (enabled || busy) 1f else 0.5f)
            .defaultMinSize(minHeight = ControlHeight)
            .clip(Corner)
            .background(background)
            .clickable(interaction, Ripple(foreground), enabled = enabled && !busy, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        CompositionLocalProvider(LocalContentColor provides foreground) {
            Row(
                Modifier.padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
                content = content,
            )
        }
        Box(Modifier.matchParentSize(), contentAlignment = Alignment.BottomStart) {
            ProgressRibbon(busy, startDelay = 60, Modifier.fillMaxWidth().height(4.dp))
        }
    }
}

@Composable
fun Button(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    kind: ButtonKind = ButtonKind.Secondary,
    enabled: Boolean = true,
    busy: Boolean = false,
    @DrawableRes icon: Int? = null,
) = Button(onClick, modifier, kind, enabled, busy) {
    icon?.let { Icon(it, size = 16.dp) }
    Text(text, style = Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 1)
}

@Composable
fun IconButton(
    @DrawableRes icon: Int,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    iconSize: Dp = 20.dp,
    enabled: Boolean = true,
) {
    val interaction = remember { MutableInteractionSource() }
    Box(
        modifier
            .press(interaction)
            .alpha(if (enabled) 1f else 0.4f)
            .size(ControlHeight)
            .clickable(interaction, Ripple(LocalContentColor.current.takeOrElse { Kiiro.colors.ink }, ControlHeight / 2), enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, size = iconSize)
    }
}

@Composable
fun TextLink(text: String, onClick: () -> Unit, modifier: Modifier = Modifier) = Text(
    text = text,
    modifier = modifier.onPress(action = onClick).padding(vertical = 8.dp),
    style = Kiiro.type.xs.copy(textDecoration = TextDecoration.Underline),
    color = Kiiro.colors.muted,
)
