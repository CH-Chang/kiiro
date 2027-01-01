package app.kiiro.ledger;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import app.kiiro.data.payments.PaymentInbox;

public class PaymentDismissReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        context
            .getSystemService(NotificationManager.class)
            .cancel(intent.getIntExtra(PaymentInbox.NOTIFICATION, 0));
    }
}
