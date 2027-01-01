package app.kiiro.ledger;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import app.kiiro.data.KiiroException;
import app.kiiro.data.payments.MatchStatus;
import app.kiiro.data.payments.PaymentInbox;
import app.kiiro.data.payments.PaymentMatch;
import app.kiiro.data.payments.PaymentRule;
import app.kiiro.data.payments.PaymentSamples;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

public class PaymentListenerService extends NotificationListenerService {

    private static final String CHANNEL = "payment-prompts";
    private static final int REMEMBERED = 20;
    private static final long REPEAT_WINDOW = 10 * 60_000L;

    private final Map<Integer, Long> handled = new LinkedHashMap<>();

    @Override
    public void onNotificationPosted(StatusBarNotification posted) {
        Notification notification = posted.getNotification();
        if (posted.getPackageName().equals(getPackageName())) return;
        if ((notification.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_ONGOING_EVENT)) != 0) return;

        List<PaymentRule> rules = savedRules();
        rules.removeIf((rule) -> !rule.getEnabled() || !rule.getPackageName().equals(posted.getPackageName()));
        if (rules.isEmpty()) return;

        String text = textOf(notification.extras);
        if (text.isEmpty() || isRepeat(Objects.hash(posted.getKey(), text), posted.getPostTime())) return;
        PaymentSamples.remember(posted.getPackageName(), text);

        for (PaymentRule rule : rules) {
            PaymentMatch match = find(rule, text);
            if (match == null || match.getStatus() != MatchStatus.Matched) continue;
            ask(rule, match, text, posted.getPostTime());
            return;
        }
    }

    private boolean isRepeat(int key, long postedAt) {
        Long previous = handled.remove(key);
        handled.put(key, postedAt);
        if (handled.size() > REMEMBERED) handled.remove(handled.keySet().iterator().next());
        return previous != null && postedAt - previous < REPEAT_WINDOW;
    }

    private List<PaymentRule> savedRules() {
        try {
            return new ArrayList<>(
                PaymentRule.parse(getSharedPreferences(PaymentInbox.PREFERENCES, MODE_PRIVATE).getString(PaymentInbox.RULES, "[]"))
            );
        } catch (KiiroException invalid) {
            return new ArrayList<>();
        }
    }

    private static PaymentMatch find(PaymentRule rule, String text) {
        try {
            return rule.find(text);
        } catch (KiiroException invalid) {
            return null;
        }
    }

    private static String textOf(Bundle extras) {
        CharSequence title = extras.getCharSequence(Notification.EXTRA_TITLE, "");
        CharSequence body = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (body == null) body = extras.getCharSequence(Notification.EXTRA_TEXT, "");
        return (title + "\n" + body).trim();
    }

    private void ask(PaymentRule rule, PaymentMatch match, String text, long postedAt) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
            new NotificationChannel(CHANNEL, getString(R.string.payment_channel), NotificationManager.IMPORTANCE_HIGH)
        );
        int id = Objects.hash(text, postedAt);
        String amount = NumberFormat.getNumberInstance(Locale.TAIWAN).format(match.getAmount());

        Intent record = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_VIEW)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(PaymentInbox.AMOUNT, match.getAmount())
            .putExtra(PaymentInbox.ITEM, match.getItem())
            .putExtra(PaymentInbox.TEXT, text)
            .putExtra(PaymentInbox.TOOL, rule.getPaymentToolId())
            .putExtra(PaymentInbox.POSTED_AT, postedAt)
            .putExtra(PaymentInbox.NOTIFICATION, id);
        Intent dismiss = new Intent(this, PaymentDismissReceiver.class).putExtra(PaymentInbox.NOTIFICATION, id);
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent open = PendingIntent.getActivity(this, id, record, flags);

        manager.notify(
            id,
            new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_payment)
                .setContentTitle(getString(R.string.payment_prompt, amount))
                .setContentText(match.getItem().isEmpty() ? text.replace('\n', ' ') : match.getItem())
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(open)
                .addAction(0, getString(R.string.payment_record), open)
                .addAction(0, getString(R.string.payment_dismiss), PendingIntent.getBroadcast(this, id, dismiss, flags))
                .build()
        );
    }
}
