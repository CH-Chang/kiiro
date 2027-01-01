package app.kiiro.screens.channels

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Category
import app.kiiro.data.model.Channel
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Chip
import app.kiiro.design.Divider
import app.kiiro.design.EmptyState
import app.kiiro.design.Expandable
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.screens.common.CategoryIcon
import app.kiiro.screens.common.groupCategories
import app.kiiro.screens.record.Badge

private const val OPEN_LIMIT = 20
private const val PREVIEW_LIMIT = 8

private data class Section(val category: Category, val items: List<Channel>)

private data class Group(val category: Category, val sections: List<Section>) {
    val items = sections.flatMap { it.items }
}

private fun groupChannels(book: Book, keyword: String): List<Group> {
    val byCategory = book.channels.filter { keyword in it.name.lowercase() }.groupBy { it.categoryId }
    return groupCategories(book.categories).map { (category, subcategories) ->
        Group(category, (listOf(category) + subcategories).mapNotNull { item -> byCategory[item.id]?.let { Section(item, it) } })
    }.filter { it.items.isNotEmpty() }
}

@Composable
fun ChannelGroups(book: Book, search: String, selected: List<String> = emptyList(), content: @Composable (List<Channel>) -> Unit) {
    val keyword = search.trim().lowercase()
    val groups = remember(book.channels, book.categories, keyword) { groupChannels(book, keyword) }
    val toggled = remember { mutableStateMapOf<String, Boolean>() }
    if (groups.isEmpty()) EmptyState("找不到符合的通路。")
    Column {
        for (group in groups) {
            key(group.category.id) {
                val open = keyword.isNotEmpty() || toggled[group.category.id] ?: (book.channels.size <= OPEN_LIMIT)
                GroupHeader(group, open, group.items.count { it.id in selected }, keyword.isEmpty()) { toggled[group.category.id] = !open }
                Expandable(open) {
                    Column(Modifier.padding(bottom = 12.dp)) {
                        for (section in group.sections) {
                            if (section.category != group.category) SectionHeader(section.category)
                            content(section.items)
                        }
                    }
                }
                Divider()
            }
        }
    }
}

@Composable
private fun GroupHeader(group: Group, open: Boolean, chosen: Int, enabled: Boolean, onToggle: () -> Unit) {
    val rotation by animateFloatAsState(if (open) 180f else 0f, tween(300), label = "group")
    Row(
        Modifier.fillMaxWidth().heightIn(min = 52.dp).onPress(enabled, action = onToggle),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CategoryIcon(group.category.icon)
        Text(group.category.name, Modifier.weight(1f), weight = Typography.Bold, maxLines = 1)
        if (chosen > 0) Badge("已選 $chosen")
        Text("${group.items.size}", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        Icon(Icons.icon_chevron_down, Modifier.graphicsLayer { rotationZ = rotation }, size = 18.dp)
    }
}

@Composable
private fun SectionHeader(category: Category) = Row(
    Modifier.padding(top = 12.dp, bottom = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    CategoryIcon(category.icon)
    Text(category.name, style = Kiiro.type.sm, color = Kiiro.colors.muted, weight = FontWeight.Medium)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ChannelChips(channels: List<Channel>, selected: List<String>, onPick: (String) -> Unit) =
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        for (channel in channels) Chip(channel.name, channel.id in selected, { onPick(channel.id) })
    }

@Composable
fun ChannelPicker(book: Book, selected: List<String>, onClose: () -> Unit, isMultiple: Boolean = false, onPick: (String) -> Unit) =
    Sheet("挑選通路", onClose) {
        var search by remember { mutableStateOf("") }
        TextInput("搜尋通路", search, { search = it })
        ChannelGroups(book, search, selected) { ChannelChips(it, selected, onPick) }
        if (isMultiple) Button("完成", onClose, Modifier.fillMaxWidth(), ButtonKind.Primary)
    }

@Composable
fun ChannelsField(label: String, book: Book, selected: List<String>, onChange: (List<String>) -> Unit) = Labelled(label) {
    var picking by remember { mutableStateOf(false) }
    val names = book.channels.filter { it.id in selected }.map { it.name }
    Button(if (book.channels.isEmpty()) "尚未建立通路" else "挑選通路", { picking = true }, enabled = book.channels.isNotEmpty())
    if (names.isNotEmpty()) {
        val rest = if (names.size > PREVIEW_LIMIT) " 等 ${names.size} 個" else ""
        Text(names.take(PREVIEW_LIMIT).joinToString("、") + rest, style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
    if (picking) {
        ChannelPicker(book, selected, { picking = false }, isMultiple = true) { onChange(if (it in selected) selected - it else selected + it) }
    }
}
