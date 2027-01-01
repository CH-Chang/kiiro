package app.kiiro.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp

fun Modifier.underlined(active: Boolean) = composed {
    val marker = Kiiro.colors.marker
    val shown by animateFloatAsState(if (active) 1f else 0f, tween(300), label = "underline")
    drawWithContent {
        drawContent()
        val height = 3.dp.toPx()
        drawRect(marker, Offset(0f, size.height - height), Size(size.width, height), alpha = shown)
    }
}

@Composable
fun Labelled(label: String, modifier: Modifier = Modifier, hint: String? = null, content: @Composable ColumnScope.() -> Unit) =
    Column(modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = Kiiro.type.sm, weight = FontWeight.Medium)
        content()
        hint?.let { Text(it, style = Kiiro.type.xs, color = Kiiro.colors.muted) }
    }

@Composable
fun TextControl(
    value: String,
    onChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "",
    maxLength: Int = Int.MAX_VALUE,
    singleLine: Boolean = true,
    secret: Boolean = false,
    enabled: Boolean = true,
    keyboard: KeyboardOptions = KeyboardOptions.Default,
    actions: KeyboardActions = KeyboardActions.Default,
    style: TextStyle = Kiiro.type.base,
) {
    val colors = Kiiro.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    PlainTextField(
        value = value,
        onChange = { onChange(it.take(maxLength)) },
        modifier = modifier
            .fillMaxWidth()
            .clip(Corner)
            .background(colors.ink.copy(alpha = 0.05f))
            .underlined(focused)
            .defaultMinSize(minHeight = ControlHeight)
            .padding(horizontal = 12.dp, vertical = 11.dp),
        style = style,
        label = label,
        placeholder = placeholder,
        singleLine = singleLine,
        secret = secret,
        enabled = enabled,
        keyboard = keyboard,
        actions = actions,
        interaction = interaction,
    )
}

@Composable
fun PlainTextField(
    value: String,
    onChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    style: TextStyle = Kiiro.type.base,
    label: String? = null,
    placeholder: String = "",
    singleLine: Boolean = true,
    secret: Boolean = false,
    enabled: Boolean = true,
    keyboard: KeyboardOptions = KeyboardOptions.Default,
    actions: KeyboardActions = KeyboardActions.Default,
    interaction: MutableInteractionSource? = null,
) = BasicTextField(
    value = value,
    onValueChange = onChange,
    modifier = modifier.semantics { label?.let { contentDescription = it } },
    enabled = enabled,
    textStyle = style.copy(color = Kiiro.colors.ink),
    keyboardOptions = keyboard,
    keyboardActions = actions,
    singleLine = singleLine,
    visualTransformation = if (secret) PasswordVisualTransformation() else VisualTransformation.None,
    interactionSource = interaction,
    cursorBrush = SolidColor(Kiiro.colors.ink),
) { field ->
    Box(contentAlignment = Alignment.CenterStart) {
        if (value.isEmpty()) Text(placeholder, style = style, color = Kiiro.colors.muted, maxLines = 1)
        field()
    }
}

@Composable
fun TextInput(
    label: String,
    value: String,
    onChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    hint: String? = null,
    placeholder: String = "",
    maxLength: Int = Int.MAX_VALUE,
    singleLine: Boolean = true,
    secret: Boolean = false,
    keyboard: KeyboardOptions = KeyboardOptions.Default,
    style: TextStyle = Kiiro.type.base,
) = Labelled(label, modifier, hint) {
    TextControl(value, onChange, Modifier, label, placeholder, maxLength, singleLine, secret, keyboard = keyboard, style = style)
}

data class Option<out T>(val value: T, val name: String, val icon: (@Composable () -> Unit)? = null)

@Composable
private fun withFeedback(action: (Boolean) -> Unit): (Boolean) -> Unit {
    val haptics = LocalHapticFeedback.current
    return {
        haptics.performHapticFeedback(if (it) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff)
        action(it)
    }
}

@Composable
fun Chip(text: String, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier, role: Role = Role.RadioButton) {
    val colors = Kiiro.colors
    val interaction = remember { MutableInteractionSource() }
    val onToggle = withFeedback { onClick() }
    val background by animateColorAsState(if (selected) colors.ink else Color.Transparent, tween(200), label = "chip")
    val foreground by animateColorAsState(if (selected) colors.paper else colors.ink, tween(200), label = "chip")
    Box(
        modifier
            .press(interaction)
            .heightIn(min = ControlHeight)
            .clip(Corner)
            .background(background)
            .border(1.dp, if (selected) colors.ink else colors.line, Corner)
            .toggleable(selected, interaction, Ripple(foreground), role = role, onValueChange = onToggle)
            .padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, style = Kiiro.type.sm, color = foreground, weight = if (selected) FontWeight.Medium else null)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> Choice(options: List<Option<T>>, selected: T, onSelect: (T) -> Unit, modifier: Modifier = Modifier) =
    FlowRow(modifier, Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp)) {
        for ((value, name) in options) Chip(name, value == selected, { onSelect(value) })
    }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> MultiChoice(options: List<Option<T>>, selected: Collection<T>, onChange: (List<T>) -> Unit, modifier: Modifier = Modifier) =
    FlowRow(modifier, Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp)) {
        for ((value, name) in options) {
            val isSelected = value in selected
            Chip(name, isSelected, { onChange(if (isSelected) selected - value else selected + value) }, role = Role.Checkbox)
        }
    }

@Composable
fun CheckField(
    label: String,
    checked: Boolean,
    onChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    hint: String? = null,
    enabled: Boolean = true,
) {
    val colors = Kiiro.colors
    val onToggle = withFeedback(onChange)
    val mark by animateFloatAsState(if (checked) 1f else 0f, tween(350, easing = Motion.Spring), label = "check")
    Row(
        modifier
            .heightIn(min = ControlHeight)
            .alpha(if (enabled) 1f else 0.5f)
            .toggleable(checked, enabled = enabled, role = Role.Checkbox, onValueChange = onToggle),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier
                .size(18.dp)
                .clip(Corner)
                .background(if (checked) colors.ink else colors.surface)
                .border(1.dp, if (checked) colors.ink else colors.ink.copy(alpha = 0.4f), Corner),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                R.drawable.icon_check,
                Modifier.graphicsLayer {
                    scaleX = mark
                    scaleY = mark
                    rotationZ = -20 * (1 - mark)
                },
                size = 13.dp,
                color = colors.paper,
            )
        }
        Column {
            Text(label, style = Kiiro.type.sm)
            hint?.let { Text(it, style = Kiiro.type.xs, color = colors.muted) }
        }
    }
}

@Composable
fun SwitchField(
    label: String,
    checked: Boolean,
    onChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    hint: String? = null,
    enabled: Boolean = true,
) {
    val colors = Kiiro.colors
    val onToggle = withFeedback(onChange)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val stretch by animateFloatAsState(if (pressed) 4f else 0f, tween(160), label = "switch")
    val shift by animateFloatAsState(if (checked) 20f else 0f, tween(350, easing = Motion.Spring), label = "switch")
    val track by animateColorAsState(colors.ink.copy(alpha = if (checked) 1f else 0.45f), tween(300), label = "switch")
    Row(
        modifier
            .fillMaxWidth()
            .heightIn(min = ControlHeight)
            .toggleable(checked, interaction, LocalIndication.current, enabled, Role.Switch, onToggle),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, style = Kiiro.type.sm, weight = FontWeight.Medium)
            hint?.let { Text(it, style = Kiiro.type.xs, color = colors.muted) }
        }
        Box(Modifier.size(44.dp, 24.dp).clip(CircleShape).background(track).padding(2.dp)) {
            Box(Modifier.graphicsLayer { translationX = (shift - stretch * shift / 20).dp.toPx() }.size((20 + stretch).dp, 20.dp).clip(CircleShape).background(colors.paper))
        }
    }
}
