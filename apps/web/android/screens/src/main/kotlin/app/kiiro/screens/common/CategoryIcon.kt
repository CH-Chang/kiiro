package app.kiiro.screens.common

import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kiiro.design.Icon
import app.kiiro.design.Icons

val categoryIcons = mapOf(
    "utensils" to Icons.icon_utensils,
    "shopping-bag" to Icons.icon_shopping_bag,
    "train" to Icons.icon_train,
    "film" to Icons.icon_film,
    "smartphone" to Icons.icon_smartphone,
    "heart-pulse" to Icons.icon_heart_pulse,
    "tag" to Icons.icon_tag,
)

@Composable
fun CategoryIcon(name: String, size: Dp = 18.dp) = Icon(categoryIcons[name] ?: Icons.icon_tag, size = size)
