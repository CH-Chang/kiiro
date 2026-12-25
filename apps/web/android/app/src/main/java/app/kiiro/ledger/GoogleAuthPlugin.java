package app.kiiro.ledger;

import android.app.PendingIntent;
import android.os.CancellationSignal;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.util.Collections;
import java.util.concurrent.Executor;

@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {

    private static final Scope DRIVE_FILE = new Scope("https://www.googleapis.com/auth/drive.file");
    private static final String SIGN_IN_FAILED = "Google 登入未完成";
    private static final String DRIVE_UNAVAILABLE = "無法連接 Google Drive,請稍後再試";
    private static final String DRIVE_FAILED = "需要授權 Google Drive 才能繼續";

    private CredentialManager credentials;
    private Executor executor;
    private ActivityResultLauncher<IntentSenderRequest> consent;
    private PluginCall pendingAuthorization;

    @Override
    public void load() {
        credentials = CredentialManager.create(getContext());
        executor = ContextCompat.getMainExecutor(getContext());
        consent = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), (result) -> {
            PluginCall call = pendingAuthorization;
            pendingAuthorization = null;
            if (call == null) return;
            try {
                resolve(call, Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(result.getData()));
            } catch (ApiException error) {
                call.reject(DRIVE_FAILED, error);
            }
        });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String clientId = call.getString("clientId");
        if (clientId == null) {
            call.reject("Missing clientId");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build())
            .build();
        credentials.getCredentialAsync(
            getActivity(),
            request,
            new CancellationSignal(),
            executor,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential credential = response.getCredential();
                    if (
                        !(credential instanceof CustomCredential) ||
                        !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())
                    ) {
                        call.reject(SIGN_IN_FAILED);
                        return;
                    }
                    try {
                        JSObject result = new JSObject();
                        result.put("credential", GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
                        call.resolve(result);
                    } catch (Exception error) {
                        call.reject(SIGN_IN_FAILED, error);
                    }
                }

                @Override
                public void onError(@NonNull GetCredentialException error) {
                    call.reject(SIGN_IN_FAILED, error);
                }
            }
        );
    }

    @PluginMethod
    public void authorizeDrive(PluginCall call) {
        AuthorizationClient client = Identity.getAuthorizationClient(getActivity());
        String rejectedToken = call.getString("rejectedToken");
        if (rejectedToken == null) {
            authorize(call, client);
            return;
        }
        client
            .clearToken(ClearTokenRequest.builder().setToken(rejectedToken).build())
            .addOnCompleteListener((cleared) -> authorize(call, client));
    }

    private void authorize(PluginCall call, AuthorizationClient client) {
        AuthorizationRequest request = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(DRIVE_FILE))
            .build();
        client
            .authorize(request)
            .addOnSuccessListener((result) -> {
                PendingIntent intent = result.getPendingIntent();
                if (!result.hasResolution() || intent == null) {
                    resolve(call, result);
                    return;
                }
                if (!Boolean.TRUE.equals(call.getBoolean("interactive", true))) {
                    call.reject(DRIVE_FAILED, "consent-required");
                    return;
                }
                if (pendingAuthorization != null) pendingAuthorization.reject(DRIVE_FAILED);
                pendingAuthorization = call;
                consent.launch(new IntentSenderRequest.Builder(intent.getIntentSender()).build());
            })
            .addOnFailureListener((error) -> call.reject(DRIVE_UNAVAILABLE, error));
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        credentials.clearCredentialStateAsync(
            new ClearCredentialStateRequest(),
            new CancellationSignal(),
            executor,
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override
                public void onResult(Void result) {
                    call.resolve();
                }

                @Override
                public void onError(@NonNull ClearCredentialException error) {
                    call.reject("登出未完成", error);
                }
            }
        );
    }

    private static void resolve(PluginCall call, AuthorizationResult authorization) {
        if (authorization.getAccessToken() == null) {
            call.reject(DRIVE_FAILED);
            return;
        }
        JSObject result = new JSObject();
        result.put("accessToken", authorization.getAccessToken());
        call.resolve(result);
    }
}
