package app.kiiro.ledger;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.common.moduleinstall.InstallStatusListener;
import com.google.android.gms.common.moduleinstall.ModuleInstall;
import com.google.android.gms.common.moduleinstall.ModuleInstallClient;
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest;
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate;
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate.InstallState;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

@CapacitorPlugin(name = "QrScanner")
public class QrScannerPlugin extends Plugin {

    private static final String UNAVAILABLE = "無法開啟掃描,請改用邀請碼";
    private static final String DOWNLOAD_FAILED = "掃描元件下載失敗,請檢查網路後重試,或改用邀請碼";

    @PluginMethod
    public void scan(PluginCall call) {
        GmsBarcodeScanner scanner = GmsBarcodeScanning.getClient(
            getActivity(),
            new GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).enableAutoZoom().build()
        );
        ModuleInstallClient modules = ModuleInstall.getClient(getActivity());
        InstallStatusListener listener = new InstallStatusListener() {
            @Override
            public void onInstallStatusUpdated(ModuleInstallStatusUpdate update) {
                int state = update.getInstallState();
                if (state == InstallState.STATE_COMPLETED) {
                    modules.unregisterListener(this);
                    start(scanner, call);
                } else if (state == InstallState.STATE_FAILED || state == InstallState.STATE_CANCELED) {
                    modules.unregisterListener(this);
                    call.reject(DOWNLOAD_FAILED);
                }
            }
        };
        modules
            .installModules(ModuleInstallRequest.newBuilder().addApi(scanner).setListener(listener).build())
            .addOnSuccessListener((response) -> {
                if (!response.areModulesAlreadyInstalled()) return;
                modules.unregisterListener(listener);
                start(scanner, call);
            })
            .addOnFailureListener((error) -> {
                modules.unregisterListener(listener);
                call.reject(DOWNLOAD_FAILED, error);
            });
    }

    private static void start(GmsBarcodeScanner scanner, PluginCall call) {
        scanner
            .startScan()
            .addOnSuccessListener((barcode) -> {
                JSObject result = new JSObject();
                result.put("text", barcode.getRawValue());
                call.resolve(result);
            })
            .addOnCanceledListener(call::resolve)
            .addOnFailureListener((error) -> call.reject(UNAVAILABLE, error));
    }
}
