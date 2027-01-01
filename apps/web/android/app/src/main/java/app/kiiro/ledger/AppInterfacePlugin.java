package app.kiiro.ledger;

import app.kiiro.data.settings.AppInterface;
import app.kiiro.data.settings.AppInterfaceStore;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppInterface")
public class AppInterfacePlugin extends Plugin {

    @PluginMethod
    public void useNative(PluginCall call) {
        call.resolve();
        new AppInterfaceStore(getContext()).switchTo(AppInterface.Native, getActivity());
    }
}
