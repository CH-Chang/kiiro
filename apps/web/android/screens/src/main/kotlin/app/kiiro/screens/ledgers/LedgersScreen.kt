package app.kiiro.screens.ledgers

import android.content.ClipData
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerRole
import app.kiiro.data.model.User
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Corner
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.Icon
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Page
import app.kiiro.design.Panel
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import kotlinx.coroutines.launch

private enum class LedgerDialogKind { Create, Edit, Join, Delete }

@Composable
fun LedgersScreen(user: User, navigator: Navigator, model: LedgersViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    var dialog by remember { mutableStateOf<LedgerDialogKind?>(null) }
    val close = { dialog = null }
    Page(
        "帳本",
        actions = {
            if (model.canShare) Button("加入帳本", { dialog = LedgerDialogKind.Join })
            Button("新增帳本", { dialog = LedgerDialogKind.Create }, kind = ButtonKind.Primary, icon = Icons.icon_plus)
        },
    ) {
        QueryView(query, onRetry = model::refresh) { book ->
            val current = book.ledger
            Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
                LedgerList(book.ledgers, current?.id, model::select)
                if (current != null) {
                    key(current.id) {
                        CurrentLedger(current, navigator) { dialog = it }
                        if (model.canShare) current.inviteCode?.let { InvitePanel(current, it, model) }
                        if (model.canShare && current.shared) MembersPanel(current, user, model)
                    }
                }
            }
            when (dialog) {
                LedgerDialogKind.Create -> LedgerDialog(null, book.cards, model, close)
                LedgerDialogKind.Edit -> LedgerDialog(current, book.cards, model, close)
                LedgerDialogKind.Join -> JoinDialog(model, close)
                LedgerDialogKind.Delete -> if (current != null) DeleteLedgerDialog(current, model, close)
                null -> Unit
            }
        }
    }
}

@Composable
private fun LedgerList(ledgers: List<Ledger>, currentId: String?, onSelect: (String) -> Unit) = Column(
    Modifier.fillMaxWidth().background(Kiiro.colors.surface, Corner).border(1.dp, Kiiro.colors.line, Corner),
) {
    ledgers.forEachIndexed { index, ledger ->
        val isCurrent = ledger.id == currentId
        if (index > 0) Divider()
        Row(
            Modifier.fillMaxWidth().heightIn(min = 56.dp).onPress { onSelect(ledger.id) }.padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(ledger.name, weight = if (isCurrent) Typography.Bold else null, maxLines = 1)
                Text(if (ledger.shared) "共用" else "個人", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            }
            if (isCurrent) Icon(Icons.icon_check, Modifier.background(Kiiro.colors.ink, CircleShape).padding(4.dp), 16.dp, Kiiro.colors.marker)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CurrentLedger(ledger: Ledger, navigator: Navigator, onOpen: (LedgerDialogKind) -> Unit) = Panel(ledger.name) {
    val rewards = when {
        ledger.ignoreRewards -> " · 忽略回饋"
        ledger.ignoredRules.isNotEmpty() -> " · 已自訂忽略規則"
        else -> ""
    }
    Text((ledger.statementDay?.let { "每月 $it 日結算" } ?: "每月月底結算") + rewards, style = Kiiro.type.sm, color = Kiiro.colors.muted)
    FlowRow(Modifier.padding(top = 16.dp), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp)) {
        Button("查看報表", { navigator.open(Route.Report) }, icon = Icons.icon_file_text)
        if (ledger.role == LedgerRole.Owner) {
            Button("編輯", { onOpen(LedgerDialogKind.Edit) }, icon = Icons.icon_pencil)
            if (!ledger.personal) IconButton(Icons.icon_trash_2, "刪除帳本", { onOpen(LedgerDialogKind.Delete) }, iconSize = 18.dp)
        }
    }
}

@Composable
private fun InvitePanel(ledger: Ledger, code: String, model: LedgersViewModel) = Panel("邀請碼") {
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    val rotating = remember { model.action() }
    var copied by remember(code) { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        SelectionContainer {
            Text(code, Modifier.fillMaxWidth().background(Kiiro.colors.sunken, Corner).padding(horizontal = 12.dp, vertical = 10.dp), weight = Typography.Bold)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
                if (copied) "已複製" else "複製",
                {
                    scope.launch {
                        clipboard.setClipEntry(ClipEntry(ClipData.newPlainText("邀請碼", code)))
                        copied = true
                    }
                },
                icon = if (copied) Icons.icon_check else Icons.icon_copy,
            )
            Button("更換", { rotating.run<Unit> { model.rotateInvite(ledger) } }, busy = rotating.busy, icon = Icons.icon_refresh_cw)
        }
        QrCode(inviteLink(model.server, code), "加入帳本的 QR Code")
        Text("用手機相機掃描,或在 KIIRO App 的「帳本 → 加入帳本」掃描。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        Text("知道邀請碼或掃描 QR Code 的人都可以加入並記帳。更換後,舊的會立即失效。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        ErrorNote(rotating.error)
    }
}

@Composable
private fun DeleteLedgerDialog(ledger: Ledger, model: LedgersViewModel, onClose: () -> Unit) {
    val action = remember { model.action() }
    FormSheet(
        "刪除「${ledger.name}」",
        "刪除帳本",
        { action.run<Unit>({ onClose() }) { model.delete(ledger) } },
        onClose,
        action.busy,
        error = action.error,
        danger = true,
    ) {
        Text("所有成員都會失去這本帳本。只記在這裡的支出,會移到記錄者的個人帳本。")
    }
}
