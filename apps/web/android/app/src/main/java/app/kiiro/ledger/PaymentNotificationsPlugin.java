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
import app.kiiro.data.KiiroException;
import app.kiiro.data.payments.DetectedPayment;
import app.kiiro.data.payments.PaymentInbox;
import app.kiiro.data.payments.PaymentMatch;
import app.kiiro.data.payments.PaymentRule;
import app.kiiro.data.payments.PaymentSample;
import app.kiiro.data.payments.PaymentSamples;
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
        preferences = getContext().getSharedPreferences(PaymentInbox.PREFERENCES, Context.MODE_PRIVATE);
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
        String rules = preferences.getString(PaymentInbox.RULES, null);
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
        } catch (KiiroException invalid) {
            call.reject(invalid.getMessage());
            return;
        }
        preferences.edit().putString(PaymentInbox.RULES, rules.toString()).apply();
        call.resolve();
    }

    @PluginMethod
    public void match(PluginCall call) {
        try {
            PaymentMatch match = PaymentRule.match(call.getData().toString(), call.getString("text", ""));
            call.resolve(
                new JSObject().put("status", match.getStatus().getKey()).put("amount", match.getAmount()).put("item", match.getItem())
            );
        } catch (KiiroException invalid) {
            call.reject(invalid.getMessage());
        }
    }

    @PluginMethod
    public void samples(PluginCall call) {
        JSArray samples = new JSArray();
        for (PaymentSample sample : PaymentSamples.all()) {
            samples.put(new JSObject().put("packageName", sample.getPackageName()).put("text", sample.getText()));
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
        DetectedPayment payment = PaymentInbox.take(getContext(), intent);
        if (payment == null) return null;
        return new JSObject()
            .put("amount", payment.getAmount())
            .put("item", payment.getItem())
            .put("text", payment.getText())
            .put("paymentToolId", payment.getPaymentToolId())
            .put("postedAt", payment.getPostedAt());
    }
}
