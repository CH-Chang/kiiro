package app.kiiro.ledger;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class WebActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SecureStoragePlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(PasskeyPlugin.class);
        registerPlugin(PaymentNotificationsPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        registerPlugin(QrScannerPlugin.class);
        registerPlugin(AppInterfacePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
