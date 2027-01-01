package app.kiiro.screens.channels

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import app.kiiro.data.model.Category
import app.kiiro.data.model.CategoryInput
import app.kiiro.data.model.Channel
import app.kiiro.design.ControlHeight
import app.kiiro.design.Corner
import app.kiiro.design.DividedColumn
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.LocalContentColor
import app.kiiro.design.Option
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.onPress
import app.kiiro.domain.Region
import app.kiiro.screens.common.CategoryIcon
import app.kiiro.screens.common.FALLBACK_CATEGORY
import app.kiiro.screens.common.categoryIcons
import app.kiiro.screens.common.categoryOptions
import app.kiiro.screens.common.regionNames

@Composable
fun ChannelDialog(
    channel: Channel?,
    categories: List<Category>,
    onClose: () -> Unit,
    model: ChannelsViewModel = hiltViewModel(),
    onSaved: (Channel) -> Unit,
) {
    var name by remember { mutableStateOf(channel?.name.orEmpty()) }
    var categoryId by remember { mutableStateOf(channel?.categoryId ?: FALLBACK_CATEGORY) }
    var region by remember { mutableStateOf(channel?.region) }
    FormSheet(
        if (channel == null) "新增通路" else "編輯通路",
        "儲存",
        { model.save(channel, name, categoryId, region, onSaved) },
        onClose,
        model.saving.busy,
        name.isNotBlank(),
        model.saving.error,
    ) {
        TextInput("通路名稱", name, { name = it }, maxLength = 50)
        SelectInput("類別", categoryOptions(categories), categoryId, { categoryId = it })
        SelectInput(
            "消費地區",
            listOf(Option<Region?>(null, "不固定")) + regionNames.map { Option(it.key, it.value) },
            region,
            { region = it },
            hint = "選了國內或海外,記帳時會自動帶入「海外消費」,每筆仍可修改",
        )
    }
}

private val blank = CategoryInput(null, "", "tag", "stone", null)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CategoriesDialog(categories: List<Category>, model: ChannelsViewModel, onClose: () -> Unit) {
    var draft by remember { mutableStateOf(blank) }
    val names = remember(categories) { categoryOptions(categories).associate { it.value to it.name } }
    val custom = categories.filter { it.userId.isNotEmpty() }
    val hasSubcategories = draft.id != null && categories.any { it.parentId == draft.id }
    FormSheet(
        "管理類別",
        if (draft.id == null) "新增類別" else "儲存變更",
        { model.saveCategory(draft) { draft = blank } },
        onClose,
        model.saving.busy,
        draft.name.isNotBlank(),
        model.saving.error,
    ) {
        DividedColumn(custom, { it.id }) { category ->
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                CategoryIcon(category.icon)
                Text(names[category.id] ?: category.name, Modifier.weight(1f), maxLines = 1)
                IconButton(
                    Icons.icon_pencil,
                    "編輯 ${category.name}",
                    { draft = CategoryInput(category.id, category.name, category.icon, category.color, category.parentId) },
                    iconSize = 16.dp,
                )
                IconButton(
                    Icons.icon_trash_2,
                    "刪除 ${category.name}",
                    { model.deleteCategory(category.id) },
                    iconSize = 16.dp,
                    enabled = !model.removing.busy,
                )
            }
        }
        ErrorNote(model.removing.error)
        TextInput("類別名稱", draft.name, { draft = draft.copy(name = it) }, maxLength = 50)
        if (hasSubcategories) {
            Text("底下還有子類別,不能再放到其他類別底下。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        } else {
            SelectInput(
                "上層類別",
                listOf(Option<String?>(null, "無")) + categories.filter { it.parentId == null && it.id != draft.id }.map { Option(it.id, it.name) },
                draft.parentId,
                { draft = draft.copy(parentId = it) },
                hint = "例如把「飲料」放在「餐飲美食」底下,適用餐飲的回饋也會算進飲料",
            )
        }
        Labelled("圖示") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (icon in categoryIcons.keys) IconChoice(icon, icon == draft.icon) { draft = draft.copy(icon = icon) }
            }
        }
        Text("刪除類別後,裡面的通路會移到上層類別,沒有上層時移到「日常綜合」。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
}

@Composable
private fun IconChoice(icon: String, selected: Boolean, onSelect: () -> Unit) {
    val colors = Kiiro.colors
    Box(
        Modifier
            .size(ControlHeight)
            .background(if (selected) colors.ink else Color.Transparent, Corner)
            .border(1.dp, if (selected) colors.ink else colors.line, Corner)
            .onPress(label = icon, action = onSelect),
        contentAlignment = Alignment.Center,
    ) {
        CompositionLocalProvider(LocalContentColor provides if (selected) colors.paper else colors.ink) { CategoryIcon(icon) }
    }
}
