package app.kiiro.screens.settings

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import app.kiiro.data.model.User
import app.kiiro.data.session.DataSource
import app.kiiro.design.Divider
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Page
import app.kiiro.design.Text
import app.kiiro.design.onPress
import app.kiiro.design.rise
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.SettingsSection
import app.kiiro.screens.payments.PaymentNotificationsPanel

private val SettingsSection.title get() = when (this) {
    SettingsSection.Account -> "帳號"
    SettingsSection.Security -> "安全與隱私"
    SettingsSection.Recording -> "記帳"
    SettingsSection.Notifications -> "付款通知"
    SettingsSection.Appearance -> "外觀"
    SettingsSection.About -> "關於"
}

private data class SectionLabel(val summary: String, @DrawableRes val icon: Int)

private fun SettingsSection.label(source: DataSource) = when (this) {
    SettingsSection.Account -> SectionLabel("顯示名稱、資料存放位置、登出", Icons.icon_user_round)
    SettingsSection.Security -> SectionLabel(securitySummary(source), Icons.icon_shield_check)
    SettingsSection.Recording -> SectionLabel("自訂付款方式、位置推薦", Icons.icon_receipt_text)
    SettingsSection.Notifications -> SectionLabel("收到通知時詢問要不要記錄", Icons.icon_bell)
    SettingsSection.Appearance -> SectionLabel("主題、動畫、切換介面", Icons.icon_palette)
    SettingsSection.About -> SectionLabel("版本、檢查更新、條款", Icons.icon_info)
}

internal fun securitySummary(source: DataSource) =
    if (source == DataSource.Server) "兩步驟驗證、Passkey、App 鎖、截圖、卡片資料" else "App 鎖、截圖、卡片資料"

@Composable
fun SettingsScreen(navigator: Navigator, model: SettingsViewModel = hiltViewModel()) = Page("設定") {
    Column {
        Divider()
        SettingsSection.entries.forEachIndexed { index, section ->
            SectionRow(section.title, section.label(model.source), Modifier.rise(index)) { navigator.open(Route.SettingsDetail(section)) }
            Divider()
        }
    }
}

@Composable
private fun SectionRow(title: String, label: SectionLabel, modifier: Modifier, onOpen: () -> Unit) = Row(
    modifier.fillMaxWidth().heightIn(min = 64.dp).onPress(action = onOpen).padding(horizontal = 8.dp, vertical = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(16.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Icon(label.icon)
    Column(Modifier.weight(1f)) {
        Text(title, weight = FontWeight.Medium)
        Text(label.summary, style = Kiiro.type.xs, color = Kiiro.colors.muted)
    }
    Icon(Icons.icon_chevron_right, size = 18.dp, color = Kiiro.colors.muted)
}

@Composable
fun SettingsDetailScreen(section: SettingsSection, user: User, navigator: Navigator) = Page(section.title, onBack = navigator::back) {
    when (section) {
        SettingsSection.Account -> AccountPanels(user)
        SettingsSection.Security -> SecurityPanels()
        SettingsSection.Recording -> PaymentToolsPanel()
        SettingsSection.Notifications -> PaymentNotificationsPanel()
        SettingsSection.Appearance -> AppearancePanels()
        SettingsSection.About -> AboutPanel()
    }
}
