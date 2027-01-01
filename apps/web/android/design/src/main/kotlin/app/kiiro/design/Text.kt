package app.kiiro.design

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.takeOrElse
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow

val LocalContentColor = compositionLocalOf { Color.Unspecified }

@Composable
fun Text(
    text: String,
    modifier: Modifier = Modifier,
    style: TextStyle = Kiiro.type.base,
    color: Color = Color.Unspecified,
    weight: FontWeight? = null,
    maxLines: Int = Int.MAX_VALUE,
) {
    val resolved = color.takeOrElse { LocalContentColor.current.takeOrElse { Kiiro.colors.ink } }
    BasicText(
        text = text,
        modifier = modifier,
        style = style.copy(color = resolved, fontWeight = weight ?: style.fontWeight),
        overflow = TextOverflow.Ellipsis,
        maxLines = maxLines,
    )
}

@Composable
fun MarkedText(text: String, style: TextStyle = Kiiro.type.base, weight: FontWeight? = null) = Text(
    text = text,
    modifier = Modifier.marked(),
    style = style,
    color = if (Kiiro.colors.isDark) Kiiro.colors.marker else Color.Unspecified,
    weight = weight,
)
