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
import java.text.NumberFormat;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.json.JSONException;

public class PaymentListenerService extends NotificationListenerService {

    static final String PREFERENCES = "payment-notifications";
    static final String RULES = "rules";
    static final String LAST_OPENED = "last-opened";
    static final String EXTRA_AMOUNT = "app.kiiro.ledger.AMOUNT";
    static final String EXTRA_ITEM = "app.kiiro.ledger.ITEM";
    static final String EXTRA_TEXT = "app.kiiro.ledger.TEXT";
    static final String EXTRA_TOOL = "app.kiiro.ledger.TOOL";
    static final String EXTRA_POSTED_AT = "app.kiiro.ledger.POSTED_AT";
    static final String EXTRA_NOTIFICATION = "app.kiiro.ledger.NOTIFICATION";

    private static final String CHANNEL = "payment-prompts";
    private static final int REMEMBERED = 20;
    private static final long REPEAT_WINDOW = 10 * 60_000L;
    private static final Deque<Sample> SAMPLES = new ArrayDeque<>();

    private final Map<Integer, Long> handled = new LinkedHashMap<>();

    static final class Sample {

        final String packageName;
        final String text;

        Sample(String packageName, String text) {
            this.packageName = packageName;
            this.text = text;
        }
    }

    static List<Sample> samples() {
        synchronized (SAMPLES) {
            return new ArrayList<>(SAMPLES);
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification posted) {
        Notification notification = posted.getNotification();
        if (posted.getPackageName().equals(getPackageName())) return;
        if ((notification.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_ONGOING_EVENT)) != 0) return;

        List<PaymentRule> rules = savedRules();
        rules.removeIf((rule) -> !rule.enabled || !rule.packageName.equals(posted.getPackageName()));
        if (rules.isEmpty()) return;

        String text = textOf(notification.extras);
        if (text.isEmpty() || isRepeat(Objects.hash(posted.getKey(), text), posted.getPostTime())) return;
        remember(new Sample(posted.getPackageName(), text));

        for (PaymentRule rule : rules) {
            PaymentRule.Match match = rule.find(text);
            if (!match.status.equals(PaymentRule.MATCHED)) continue;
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
            return PaymentRule.parse(getSharedPreferences(PREFERENCES, MODE_PRIVATE).getString(RULES, "[]"));
        } catch (JSONException | IllegalArgumentException invalid) {
            return new ArrayList<>();
        }
    }

    private static String textOf(Bundle extras) {
        CharSequence title = extras.getCharSequence(Notification.EXTRA_TITLE, "");
        CharSequence body = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (body == null) body = extras.getCharSequence(Notification.EXTRA_TEXT, "");
        return (title + "\n" + body).trim();
    }

    private static void remember(Sample sample) {
        synchronized (SAMPLES) {
            SAMPLES.addFirst(sample);
            if (SAMPLES.size() > REMEMBERED) SAMPLES.removeLast();
        }
    }

    private void ask(PaymentRule rule, PaymentRule.Match match, String text, long postedAt) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
            new NotificationChannel(CHANNEL, getString(R.string.payment_channel), NotificationManager.IMPORTANCE_HIGH)
        );
        int id = Objects.hash(text, postedAt);
        String amount = NumberFormat.getNumberInstance(Locale.TAIWAN).format(match.amount);

        Intent record = new Intent(this, MainActivity.class)
            .setAction(Intent.ACTION_VIEW)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA_AMOUNT, match.amount)
            .putExtra(EXTRA_ITEM, match.item)
            .putExtra(EXTRA_TEXT, text)
            .putExtra(EXTRA_TOOL, rule.paymentToolId)
            .putExtra(EXTRA_POSTED_AT, postedAt)
            .putExtra(EXTRA_NOTIFICATION, id);
        Intent dismiss = new Intent(this, PaymentDismissReceiver.class).putExtra(EXTRA_NOTIFICATION, id);
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent open = PendingIntent.getActivity(this, id, record, flags);

        manager.notify(
            id,
            new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_payment)
                .setContentTitle(getString(R.string.payment_prompt, amount))
                .setContentText(match.item.isEmpty() ? text.replace('\n', ' ') : match.item)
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
