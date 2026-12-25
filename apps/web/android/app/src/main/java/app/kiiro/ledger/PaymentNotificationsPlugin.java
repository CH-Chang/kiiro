package app.kiiro.ledger;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONException;

@CapacitorPlugin(
    name = "PaymentNotifications",
    permissions = @Permission(alias = "prompts", strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class PaymentNotificationsPlugin extends Plugin {

    private SharedPreferences preferences;
    private JSObject pending;

    @Override
    public void load() {
        preferences = getContext().getSharedPreferences(PaymentListenerService.PREFERENCES, Context.MODE_PRIVATE);
        pending = takePayment(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        JSObject payment = takePayment(intent);
        if (payment == null) return;
        if (hasListeners("payment")) notifyListeners("payment", payment);
        else pending = payment;
    }

    @PluginMethod
    public void takePending(PluginCall call) {
        JSObject result = new JSObject();
        if (pending != null) result.put("payment", pending);
        pending = null;
        call.resolve(result);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put(
            "listening",
            NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName())
        );
        result.put("canPrompt", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        call.resolve(result);
    }

    @PluginMethod
    public void openListenerSettings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
        call.resolve();
    }

    @PluginMethod
    public void allowPrompts(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("prompts") != PermissionState.GRANTED) {
            requestPermissionForAlias("prompts", call, "promptsAnswered");
            return;
        }
        finishPrompts(call, getContext().getSystemService(NotificationManager.class).areNotificationsEnabled());
    }

    @PermissionCallback
    private void promptsAnswered(PluginCall call) {
        finishPrompts(call, getPermissionState("prompts") != PermissionState.DENIED);
    }

    private void finishPrompts(PluginCall call, boolean allowed) {
        if (!allowed && call.getBoolean("openSettings", false)) openAppNotificationSettings();
        call.resolve();
    }

    @PluginMethod
    public void getRules(PluginCall call) throws JSONException {
        String rules = preferences.getString(PaymentListenerService.RULES, null);
        JSObject result = new JSObject();
        if (rules != null) result.put("rules", new JSArray(rules));
        call.resolve(result);
    }

    @PluginMethod
    public void setRules(PluginCall call) {
        JSArray rules = call.getArray("rules");
        if (rules == null) {
            call.reject("Missing rules");
            return;
        }
        try {
            PaymentRule.parse(rules.toString());
        } catch (JSONException | IllegalArgumentException invalid) {
            call.reject(invalid.getMessage());
            return;
        }
        preferences.edit().putString(PaymentListenerService.RULES, rules.toString()).apply();
        call.resolve();
    }

    @PluginMethod
    public void match(PluginCall call) {
        try {
            PaymentRule.Match match = new PaymentRule(call.getData()).find(call.getString("text", ""));
            call.resolve(
                new JSObject().put("status", match.status).put("amount", match.amount).put("item", match.item)
            );
        } catch (IllegalArgumentException invalid) {
            call.reject(invalid.getMessage());
        }
    }

    @PluginMethod
    public void samples(PluginCall call) {
        JSArray samples = new JSArray();
        for (PaymentListenerService.Sample sample : PaymentListenerService.samples()) {
            samples.put(new JSObject().put("packageName", sample.packageName).put("text", sample.text));
        }
        call.resolve(new JSObject().put("samples", samples));
    }

    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager packages = getContext().getPackageManager();
        Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        JSArray apps = new JSArray();
        for (ResolveInfo info : packages.queryIntentActivities(launcher, 0)) {
            if (info.activityInfo.packageName.equals(getContext().getPackageName())) continue;
            apps.put(
                new JSObject().put("packageName", info.activityInfo.packageName).put("name", info.loadLabel(packages).toString())
            );
        }
        call.resolve(new JSObject().put("apps", apps));
    }

    private void openAppNotificationSettings() {
        getActivity()
            .startActivity(
                new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
            );
    }

    private JSObject takePayment(Intent intent) {
        if (intent == null || !intent.hasExtra(PaymentListenerService.EXTRA_AMOUNT)) return null;
        int notification = intent.getIntExtra(PaymentListenerService.EXTRA_NOTIFICATION, 0);
        if (notification == preferences.getInt(PaymentListenerService.LAST_OPENED, 0)) return null;
        preferences.edit().putInt(PaymentListenerService.LAST_OPENED, notification).apply();
        JSObject payment = new JSObject()
            .put("amount", intent.getDoubleExtra(PaymentListenerService.EXTRA_AMOUNT, 0))
            .put("item", intent.getStringExtra(PaymentListenerService.EXTRA_ITEM))
            .put("text", intent.getStringExtra(PaymentListenerService.EXTRA_TEXT))
            .put("paymentToolId", intent.getStringExtra(PaymentListenerService.EXTRA_TOOL))
            .put("postedAt", intent.getLongExtra(PaymentListenerService.EXTRA_POSTED_AT, 0));
        getContext().getSystemService(NotificationManager.class).cancel(notification);
        return payment;
    }
}
