package app.kiiro.ledger;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private static final int CONNECT_TIMEOUT_MS = 15_000;
    private static final int READ_TIMEOUT_MS = 30_000;
    private static final int MAX_REDIRECTS = 5;
    private static final int BUFFER_SIZE = 32 * 1024;
    private static final long PROGRESS_INTERVAL_MS = 100;
    private static final String APK_MIME = "application/vnd.android.package-archive";
    private static final String PERMISSION_ERROR = "需要允許安裝未知來源的應用程式";
    private static final String DOWNLOAD_ERROR = "下載更新失敗,請稍後再試";
    private static final String INSTALL_ERROR = "無法開啟安裝程式";

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean downloading = new AtomicBoolean(false);
    private ActivityResultLauncher<Intent> unknownSources;
    private PluginCall pendingCall;
    private File pendingApk;

    @Override
    public void load() {
        unknownSources = bridge.registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), (result) -> {
            PluginCall call = pendingCall;
            File apk = pendingApk;
            pendingCall = null;
            pendingApk = null;
            if (call == null || apk == null) return;
            if (!getContext().getPackageManager().canRequestPackageInstalls()) {
                call.reject(PERMISSION_ERROR);
                return;
            }
            launchInstaller(call, apk);
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
    }

    @PluginMethod
    public void install(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !isAllowedUrl(url)) {
            call.reject("無效的更新網址");
            return;
        }
        if (pendingCall != null || !downloading.compareAndSet(false, true)) {
            call.reject("更新進行中");
            return;
        }
        executor.execute(() -> {
            try {
                File apk = downloadApk(url);
                AppCompatActivity activity = getActivity();
                if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
                    downloading.set(false);
                    call.reject(DOWNLOAD_ERROR);
                    return;
                }
                activity.runOnUiThread(() -> {
                    downloading.set(false);
                    requestInstall(call, apk);
                });
            } catch (Exception error) {
                downloading.set(false);
                call.reject(DOWNLOAD_ERROR, error);
            }
        });
    }

    private File downloadApk(String initialUrl) throws IOException {
        File dir = new File(getContext().getCacheDir(), "updates");
        if (dir.exists()) {
            File[] existing = dir.listFiles();
            if (existing != null) {
                for (File entry : existing) entry.delete();
            }
        } else if (!dir.mkdirs()) {
            throw new IOException("Cannot create update directory");
        }
        File part = new File(dir, "update.apk.part");
        File target = new File(dir, "update.apk");
        HttpURLConnection connection = openConnection(initialUrl);
        try {
            long total = connection.getContentLengthLong();
            long received = 0;
            long lastEmit = 0;
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(part)) {
                byte[] buffer = new byte[BUFFER_SIZE];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    output.write(buffer, 0, read);
                    received += read;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit >= PROGRESS_INTERVAL_MS) {
                        emitProgress(received, total);
                        lastEmit = now;
                    }
                }
            }
            emitProgress(received, total);
            if (!part.renameTo(target)) throw new IOException("Cannot finalize update file");
            return target;
        } catch (IOException error) {
            part.delete();
            throw error;
        } finally {
            connection.disconnect();
        }
    }

    private HttpURLConnection openConnection(String initialUrl) throws IOException {
        String current = initialUrl;
        for (int hops = 0; hops <= MAX_REDIRECTS; hops++) {
            if (!isAllowedUrl(current)) throw new IOException("Disallowed update URL");
            HttpURLConnection connection = (HttpURLConnection) new URL(current).openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setRequestProperty("User-Agent", "KIIRO-Android");
            int code = connection.getResponseCode();
            if (code >= 300 && code < 400) {
                String location = connection.getHeaderField("Location");
                connection.disconnect();
                if (location == null || location.isEmpty()) throw new IOException("Missing redirect location");
                current = URI.create(current).resolve(location).toString();
                continue;
            }
            if (code < 200 || code >= 300) {
                connection.disconnect();
                throw new IOException("HTTP " + code);
            }
            return connection;
        }
        throw new IOException("Too many redirects");
    }

    private void requestInstall(PluginCall call, File apk) {
        if (!getContext().getPackageManager().canRequestPackageInstalls()) {
            pendingCall = call;
            pendingApk = apk;
            Intent settings = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            try {
                unknownSources.launch(settings);
            } catch (Exception error) {
                pendingCall = null;
                pendingApk = null;
                call.reject(PERMISSION_ERROR, error);
            }
            return;
        }
        launchInstaller(call, apk);
    }

    private void launchInstaller(PluginCall call, File apk) {
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
            Intent intent = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, APK_MIME)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject(INSTALL_ERROR, error);
        }
    }

    private void emitProgress(long received, long total) {
        if (!hasListeners("progress")) return;
        JSObject data = new JSObject();
        data.put("received", received);
        data.put("total", total);
        notifyListeners("progress", data);
    }

    static boolean isAllowedUrl(String value) {
        try {
            URI uri = URI.create(value);
            if (!"https".equalsIgnoreCase(uri.getScheme())) return false;
            String host = uri.getHost();
            if (host == null) return false;
            String lower = host.toLowerCase(Locale.ROOT);
            return lower.equals("github.com") || lower.endsWith(".github.com") || lower.endsWith(".githubusercontent.com");
        } catch (IllegalArgumentException error) {
            return false;
        }
    }
}
