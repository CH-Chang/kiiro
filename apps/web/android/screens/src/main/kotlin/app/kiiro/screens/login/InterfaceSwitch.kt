package app.kiiro.screens.login

import androidx.activity.compose.LocalActivity
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import app.kiiro.data.settings.AppInterface
import app.kiiro.data.settings.AppInterfaceStore
import app.kiiro.design.Button

@Composable
fun InterfaceSwitch(modifier: Modifier = Modifier) {
    val activity = checkNotNull(LocalActivity.current)
    Button("切換到網頁版", { AppInterfaceStore(activity.applicationContext).switchTo(AppInterface.Web, activity) }, modifier)
}
