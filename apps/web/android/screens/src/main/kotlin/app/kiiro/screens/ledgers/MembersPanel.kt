package app.kiiro.screens.ledgers

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerRole
import app.kiiro.data.model.Member
import app.kiiro.data.model.User
import app.kiiro.design.Button
import app.kiiro.design.DividedColumn
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Option
import app.kiiro.design.Panel
import app.kiiro.design.Select
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.screens.common.QueryView

private val roleNames = mapOf(LedgerRole.Owner to "擁有者", LedgerRole.Editor to "可以記帳", LedgerRole.Viewer to "只能查看")
private val assignableRoles = listOf(LedgerRole.Editor, LedgerRole.Viewer).map { Option(it, roleNames.getValue(it)) }

@Composable
fun MembersPanel(ledger: Ledger, user: User, model: LedgersViewModel) {
    val members by remember(ledger.id) { model.members(ledger) }.collectAsStateWithLifecycle(null)
    val changing = remember { model.action() }
    var adding by remember { mutableStateOf(false) }
    var removing by remember { mutableStateOf<Member?>(null) }
    var transferring by remember { mutableStateOf<Member?>(null) }
    val isOwner = ledger.role == LedgerRole.Owner
    Panel("成員", action = { if (isOwner) Button("邀請成員", { adding = true }, icon = Icons.icon_user_plus) }) {
        QueryView(members, onRetry = model::refresh) { list ->
            DividedColumn(list, { it.userId }) { member ->
                MemberRow(member, member.userId == user.id, isOwner, { removing = member }) { role ->
                    if (role == LedgerRole.Owner) transferring = member
                    else changing.run<Unit> { model.changeRole(ledger, member, role) }
                }
            }
        }
        if (transferring == null) ErrorNote(changing.error)
    }
    if (adding) InviteMemberDialog(ledger, model) { adding = false }
    removing?.let { RemoveMemberDialog(ledger, it, it.userId == user.id, model) { removing = null } }
    transferring?.let { member ->
        FormSheet(
            "轉移擁有權",
            "轉移",
            { changing.run<Unit>({ transferring = null }) { model.changeRole(ledger, member, LedgerRole.Owner) } },
            { transferring = null },
            changing.busy,
            error = changing.error,
            danger = true,
        ) {
            Text("${member.name} 會成為擁有者,你會改為可以記帳的成員。")
        }
    }
}

@Composable
private fun MemberRow(member: Member, isSelf: Boolean, isOwner: Boolean, onRemove: () -> Unit, onChange: (LedgerRole) -> Unit) = Row(
    Modifier.padding(vertical = 12.dp),
    horizontalArrangement = Arrangement.spacedBy(12.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Column(Modifier.weight(1f)) {
        Text(if (isSelf) "${member.name}(你)" else member.name, weight = FontWeight.Medium, maxLines = 1)
        val detail = if (member.accepted) member.email else "等待對方同意"
        detail?.let { Text(it, style = Kiiro.type.sm, color = Kiiro.colors.muted, maxLines = 1) }
    }
    if (isOwner && member.role != LedgerRole.Owner) {
        val options = if (member.accepted) assignableRoles + Option(LedgerRole.Owner, "轉移擁有權") else assignableRoles
        Select(options, member.role, onChange, Modifier.width(128.dp), "${member.name} 的權限")
    } else {
        Text(roleNames.getValue(member.role), style = Kiiro.type.sm)
    }
    if (member.role != LedgerRole.Owner && (isOwner || isSelf)) {
        IconButton(Icons.icon_user_minus, if (isSelf) "退出帳本" else "移除 ${member.name}", onRemove, iconSize = 18.dp)
    }
}

@Composable
private fun InviteMemberDialog(ledger: Ledger, model: LedgersViewModel, onClose: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var role by remember { mutableStateOf(LedgerRole.Editor) }
    val action = remember { model.action() }
    FormSheet(
        "邀請成員",
        "邀請",
        { action.run<Unit>({ onClose() }) { model.addMember(ledger, email, role) } },
        onClose,
        action.busy,
        '@' in email,
        action.error,
    ) {
        TextInput(
            "Google 帳號 Email",
            email,
            { email = it },
            hint = "對方登入後要按「加入」,才看得到帳本",
            keyboard = KeyboardOptions(keyboardType = KeyboardType.Email),
        )
        SelectInput("權限", assignableRoles, role, { role = it })
    }
}

@Composable
private fun RemoveMemberDialog(ledger: Ledger, member: Member, isLeaving: Boolean, model: LedgersViewModel, onClose: () -> Unit) {
    val action = remember { model.action() }
    FormSheet(
        if (isLeaving) "退出帳本" else "移除 ${member.name}",
        if (isLeaving) "退出" else "移除",
        { action.run<Unit>({ onClose() }) { model.removeMember(ledger, member) } },
        onClose,
        action.busy,
        error = action.error,
        danger = true,
    ) {
        Text("已記錄的支出會留在帳本。${if (isLeaving) "之後需要新的邀請才能再加入。" else "邀請碼會同時更換。"}")
    }
}
