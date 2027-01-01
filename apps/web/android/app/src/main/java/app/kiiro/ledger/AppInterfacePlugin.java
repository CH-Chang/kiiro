package app.kiiro.ledger;

import app.kiiro.data.settings.AppInterface;
import app.kiiro.data.settings.AppInterfaceStore;
import app.kiiro.data.settings.AppLock;
import app.kiiro.data.settings.AppLockStore;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import dagger.hilt.EntryPoint;
import dagger.hilt.InstallIn;
import dagger.hilt.android.EntryPointAccessors;
import dagger.hilt.components.SingletonComponent;

@CapacitorPlugin(name = "AppInterface")
public class AppInterfacePlugin extends Plugin {

    @EntryPoint
    @InstallIn(SingletonComponent.class)
    public interface Dependencies {
        AppLockStore appLock();
    }

    private AppLockStore appLock;

    @Override
    public void load() {
        appLock = EntryPointAccessors.fromApplication(getContext().getApplicationContext(), Dependencies.class).appLock();
    }

    @PluginMethod
    public void useNative(PluginCall call) {
        call.resolve();
        new AppInterfaceStore(getContext()).switchTo(AppInterface.Native, getActivity());
    }

    @PluginMethod
    public void getLock(PluginCall call) {
        AppLock lock = appLock.getLock().getValue();
        JSObject result = new JSObject();
        if (lock != null) {
            result.put("lock", new JSObject().put("enabled", lock.getEnabled()).put("allowScreenshots", lock.getAllowScreenshots()));
        }
        call.resolve(result);
    }

    @PluginMethod
    public void setLock(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        Boolean allowScreenshots = call.getBoolean("allowScreenshots");
        if (enabled == null || allowScreenshots == null) {
            call.reject("Missing lock settings");
            return;
        }
        appLock.save(new AppLock(enabled, allowScreenshots));
        call.resolve();
    }
}
