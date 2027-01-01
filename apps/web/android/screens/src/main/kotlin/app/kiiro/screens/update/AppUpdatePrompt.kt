package app.kiiro.screens.update

import android.content.ActivityNotFoundException
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.update.Download
import app.kiiro.data.update.formatVersion
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.ErrorNote
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.LocalLocked
import app.kiiro.design.Sheet
import app.kiiro.design.Text

@Composable
fun AppUpdateCheck(model: UpdateViewModel = hiltViewModel()) = LifecycleEventEffect(Lifecycle.Event.ON_START) { model.checkOnOpen() }

@Composable
fun AppUpdatePrompt(model: UpdateViewModel = hiltViewModel()) {
    val offer by model.offer.collectAsStateWithLifecycle()
    PermissionRequest(model)
    val update = offer ?: return
    if (LocalLocked.current) return
    val installing = model.installing
    Sheet("有新版本", model::dismiss) {
        Text("目前版本 ${formatVersion(model.currentVersion)}，可更新至 ${formatVersion(update.version)}。", style = Kiiro.type.sm)
        if (update.notes.isNotEmpty()) {
            Box(
                Modifier
                    .fillMaxWidth()
                    .heightIn(max = 160.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(Kiiro.colors.sunken)
                    .verticalScroll(rememberScrollState())
                    .padding(12.dp),
            ) {
                Text(update.notes, style = Kiiro.type.xs, color = Kiiro.colors.muted)
            }
        }
        if (installing.busy) DownloadProgress(model.progress)
        ErrorNote(installing.error)
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp, Alignment.End)) {
            Button("稍後", model::dismiss, enabled = !installing.busy)
            val label = if (installing.error == null) "立即更新" else "重試"
            Button(label, { model.install(update) }, kind = ButtonKind.Primary, busy = installing.busy)
        }
    }
}

@Composable
private fun DownloadProgress(progress: Download.Progress?) = Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
    val percent = progress?.takeIf { it.total > 0 }?.let { (it.received * 100 / it.total).toInt().coerceAtMost(100) }
    val fraction by animateFloatAsState((percent ?: 0) / 100f, tween(150), label = "download")
    Box(Modifier.fillMaxWidth().height(8.dp).clip(CircleShape).background(Kiiro.colors.sunken)) {
        Box(Modifier.fillMaxWidth(fraction).fillMaxHeight().background(Kiiro.colors.marker))
    }
    Text(if (percent == null) "下載中…" else "下載中 $percent%", style = Kiiro.type.xs, color = Kiiro.colors.muted)
}

@Composable
private fun PermissionRequest(model: UpdateViewModel) {
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { model.permission?.complete(Unit) }
    val request = model.permission
    LaunchedEffect(request) {
        if (request == null) return@LaunchedEffect
        try {
            launcher.launch(model.permissionIntent)
        } catch (_: ActivityNotFoundException) {
            request.complete(Unit)
        }
    }
}

@Composable
fun UpdateCheck(model: UpdateViewModel = hiltViewModel()) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
        Button("檢查更新", model::check, busy = model.checking.busy, icon = Icons.icon_refresh_cw)
        if (model.isLatest) Text("已是最新版本", style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
    ErrorNote(model.checking.error)
}
