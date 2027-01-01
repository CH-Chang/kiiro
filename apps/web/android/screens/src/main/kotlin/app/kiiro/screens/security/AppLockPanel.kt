package app.kiiro.screens.security

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.unit.dp
import androidx.fragment.app.FragmentActivity
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.design.ErrorNote
import app.kiiro.design.Panel
import app.kiiro.design.SwitchField

@Composable
fun AppLockPanel() {
    val model = hiltViewModel<AppLockViewModel>()
    val activity = LocalActivity.current as FragmentActivity
    val saved by model.lock.collectAsStateWithLifecycle()
    val lock = saved ?: return
    Panel("App 鎖與截圖") {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SwitchField(
                "用指紋解鎖",
                lock.enabled,
                { model.setEnabled(it, activity) },
                hint = "開啟 App 或離開超過 1 分鐘後需要解鎖,也可以用臉部辨識或手機的螢幕鎖定。",
                enabled = !model.switching.busy,
            )
            ErrorNote(model.switching.error)
            SwitchField(
                "允許螢幕截圖",
                lock.allowScreenshots,
                model::setAllowScreenshots,
                hint = "關閉後無法截圖或錄製畫面,最近使用的 App 也不會顯示內容。",
            )
        }
    }
}
