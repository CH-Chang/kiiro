package app.kiiro.ledger;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class AppUpdatePluginTest {

    @Test
    public void acceptsOnlyGitHubHttpsUrls() {
        assertTrue(AppUpdatePlugin.isAllowedUrl("https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk"));
        assertTrue(AppUpdatePlugin.isAllowedUrl("https://objects.githubusercontent.com/github-production-release-asset/kiiro.apk"));
        assertTrue(AppUpdatePlugin.isAllowedUrl("https://release-assets.githubusercontent.com/asset.apk?sig=1"));
        assertTrue(AppUpdatePlugin.isAllowedUrl("HTTPS://GITHUB.COM/CH-Chang/kiiro/releases/latest"));
    }

    @Test
    public void rejectsInsecureOrUnknownHosts() {
        assertFalse(AppUpdatePlugin.isAllowedUrl("http://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro.apk"));
        assertFalse(AppUpdatePlugin.isAllowedUrl("https://evilgithub.com/kiiro.apk"));
        assertFalse(AppUpdatePlugin.isAllowedUrl("https://example.com/kiiro.apk"));
        assertFalse(AppUpdatePlugin.isAllowedUrl("https://githubusercontent.com.evil.com/kiiro.apk"));
        assertFalse(AppUpdatePlugin.isAllowedUrl("not a url"));
        assertFalse(AppUpdatePlugin.isAllowedUrl(""));
    }
}
