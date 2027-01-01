package app.kiiro.screens.common

import android.widget.Toast
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler

const val PUBLIC_SITE = "https://kiiro.0000886.xyz"

@Composable
fun rememberLinkOpener(): (String) -> Unit {
    val links = LocalUriHandler.current
    val context = LocalContext.current
    return remember(links, context) {
        { url: String ->
            try {
                links.openUri(url)
            } catch (_: IllegalArgumentException) {
                Toast.makeText(context, "這台裝置沒有可以開啟連結的 App", Toast.LENGTH_LONG).show()
            }
        }
    }
}
