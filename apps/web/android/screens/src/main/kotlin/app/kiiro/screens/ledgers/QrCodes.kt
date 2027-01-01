package app.kiiro.screens.ledgers

import android.content.Context
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.kiiro.data.KiiroException
import com.google.android.gms.common.moduleinstall.InstallStatusListener
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate.InstallState
import com.google.android.gms.tasks.Task
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine

private const val UNAVAILABLE = "無法開啟掃描,請改用邀請碼"
private const val DOWNLOAD_FAILED = "掃描元件下載失敗,請檢查網路後重試,或改用邀請碼"

@Composable
fun QrCode(text: String, label: String) {
    val matrix = remember(text) { QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, mapOf(EncodeHintType.MARGIN to 2)) }
    Canvas(Modifier.size(192.dp).semantics { contentDescription = label }) {
        drawRect(Color.White)
        val cell = size.width / matrix.width
        for (y in 0 until matrix.height) {
            for (x in 0 until matrix.width) {
                if (matrix[x, y]) drawRect(Color.Black, Offset(x * cell, y * cell), Size(cell + 0.5f, cell + 0.5f))
            }
        }
    }
}

suspend fun scanQrCode(context: Context): String? {
    val options = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).enableAutoZoom().build()
    val scanner = GmsBarcodeScanning.getClient(context, options)
    install(context, scanner)
    return scanner.startScan().await(UNAVAILABLE)?.rawValue
}

private suspend fun install(context: Context, scanner: GmsBarcodeScanner) = suspendCancellableCoroutine { continuation ->
    val modules = ModuleInstall.getClient(context)
    val listener = object : InstallStatusListener {
        override fun onInstallStatusUpdated(update: ModuleInstallStatusUpdate) {
            when (update.installState) {
                InstallState.STATE_COMPLETED -> finish(null)
                InstallState.STATE_FAILED, InstallState.STATE_CANCELED -> finish(KiiroException(DOWNLOAD_FAILED))
            }
        }

        fun finish(error: KiiroException?) {
            modules.unregisterListener(this)
            if (!continuation.isActive) return
            if (error == null) continuation.resume(Unit) else continuation.resumeWithException(error)
        }
    }
    continuation.invokeOnCancellation { modules.unregisterListener(listener) }
    modules.installModules(ModuleInstallRequest.newBuilder().addApi(scanner).setListener(listener).build())
        .addOnSuccessListener { if (it.areModulesAlreadyInstalled()) listener.finish(null) }
        .addOnFailureListener { listener.finish(KiiroException(DOWNLOAD_FAILED)) }
}

private suspend fun <T> Task<T>.await(failure: String): T? = suspendCancellableCoroutine { continuation ->
    addOnSuccessListener { continuation.resume(it) }
    addOnCanceledListener { continuation.resume(null) }
    addOnFailureListener { continuation.resumeWithException(KiiroException(failure)) }
}
