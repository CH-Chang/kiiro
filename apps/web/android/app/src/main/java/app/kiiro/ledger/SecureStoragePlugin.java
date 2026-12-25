package app.kiiro.ledger;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.UnrecoverableKeyException;
import javax.crypto.AEADBadTagException;
import org.json.JSONObject;

@CapacitorPlugin(name = "SecureStorage")
public class SecureStoragePlugin extends Plugin {

    private final KeystoreCipher cipher = new KeystoreCipher();
    private SharedPreferences preferences;

    @Override
    public void load() {
        preferences = getContext().getSharedPreferences("secure-storage", Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void get(PluginCall call) {
        String key = requireString(call, "key");
        if (key == null) return;
        String sealed = preferences.getString(key, null);
        try {
            resolve(call, sealed == null ? null : cipher.decrypt(key, sealed));
        } catch (AEADBadTagException | UnrecoverableKeyException unreadable) {
            preferences.edit().remove(key).apply();
            resolve(call, null);
        } catch (Exception error) {
            call.reject("無法讀取裝置上的安全資料", error);
        }
    }

    @PluginMethod
    public void set(PluginCall call) {
        String key = requireString(call, "key");
        String value = requireString(call, "value");
        if (key == null || value == null) return;
        try {
            if (preferences.edit().putString(key, cipher.encrypt(key, value)).commit()) call.resolve();
            else call.reject("無法儲存到裝置");
        } catch (Exception error) {
            call.reject("無法加密裝置上的資料", error);
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        String key = requireString(call, "key");
        if (key == null) return;
        preferences.edit().remove(key).commit();
        call.resolve();
    }

    @PluginMethod
    public void clear(PluginCall call) {
        String prefix = requireString(call, "prefix");
        if (prefix == null) return;
        SharedPreferences.Editor editor = preferences.edit();
        for (String key : preferences.getAll().keySet()) {
            if (key.startsWith(prefix)) editor.remove(key);
        }
        editor.commit();
        call.resolve();
    }

    private static String requireString(PluginCall call, String name) {
        String value = call.getString(name);
        if (value == null) call.reject("Missing " + name);
        return value;
    }

    private static void resolve(PluginCall call, String value) {
        JSObject result = new JSObject();
        result.put("value", value == null ? JSONObject.NULL : value);
        call.resolve(result);
    }
}
