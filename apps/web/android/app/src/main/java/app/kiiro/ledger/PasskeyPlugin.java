package app.kiiro.ledger;

import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.CreateCredentialResponse;
import androidx.credentials.CreatePublicKeyCredentialRequest;
import androidx.credentials.CreatePublicKeyCredentialResponse;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPublicKeyCredentialOption;
import androidx.credentials.PublicKeyCredential;
import androidx.credentials.exceptions.CreateCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.Executor;

@CapacitorPlugin(name = "Passkey")
public class PasskeyPlugin extends Plugin {

    private static final String FAILED = "Passkey 未完成";

    private CredentialManager credentials;
    private Executor executor;

    @Override
    public void load() {
        credentials = CredentialManager.create(getContext());
        executor = ContextCompat.getMainExecutor(getContext());
    }

    @PluginMethod
    public void create(PluginCall call) {
        CreatePublicKeyCredentialRequest request;
        try {
            request = new CreatePublicKeyCredentialRequest(call.getString("options", ""));
        } catch (IllegalArgumentException error) {
            call.reject(FAILED, error);
            return;
        }
        credentials.createCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            executor,
            new CredentialManagerCallback<CreateCredentialResponse, CreateCredentialException>() {
                @Override
                public void onResult(CreateCredentialResponse response) {
                    if (response instanceof CreatePublicKeyCredentialResponse) {
                        resolve(call, ((CreatePublicKeyCredentialResponse) response).getRegistrationResponseJson());
                    } else {
                        call.reject(FAILED);
                    }
                }

                @Override
                public void onError(@NonNull CreateCredentialException error) {
                    call.reject(FAILED, error.getType(), error);
                }
            }
        );
    }

    @PluginMethod
    public void get(PluginCall call) {
        GetCredentialRequest request;
        try {
            request = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetPublicKeyCredentialOption(call.getString("options", "")))
                .build();
        } catch (IllegalArgumentException error) {
            call.reject(FAILED, error);
            return;
        }
        credentials.getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            executor,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    if (response.getCredential() instanceof PublicKeyCredential) {
                        resolve(call, ((PublicKeyCredential) response.getCredential()).getAuthenticationResponseJson());
                    } else {
                        call.reject(FAILED);
                    }
                }

                @Override
                public void onError(@NonNull GetCredentialException error) {
                    call.reject(FAILED, error.getType(), error);
                }
            }
        );
    }

    private static void resolve(PluginCall call, String response) {
        JSObject result = new JSObject();
        result.put("response", response);
        call.resolve(result);
    }
}
