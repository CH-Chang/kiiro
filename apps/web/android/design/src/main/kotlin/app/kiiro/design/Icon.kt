package app.kiiro.design

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.takeOrElse
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

typealias Icons = R.drawable

@Composable
fun Icon(@DrawableRes id: Int, modifier: Modifier = Modifier, size: Dp = 20.dp, color: Color = Color.Unspecified) = Image(
    painter = painterResource(id),
    contentDescription = null,
    modifier = modifier.size(size),
    colorFilter = ColorFilter.tint(color.takeOrElse { LocalContentColor.current.takeOrElse { Kiiro.colors.ink } }),
)
