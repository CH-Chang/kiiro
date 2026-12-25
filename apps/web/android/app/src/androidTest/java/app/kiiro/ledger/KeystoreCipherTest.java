package app.kiiro.ledger;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertThrows;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import javax.crypto.AEADBadTagException;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class KeystoreCipherTest {

    private final KeystoreCipher cipher = new KeystoreCipher();

    @Test
    public void roundTripsWithoutExposingPlainText() throws Exception {
        String sealed = cipher.encrypt("card:1", "3410");
        assertFalse(sealed.contains("3410"));
        assertNotEquals(sealed, cipher.encrypt("card:1", "3410"));
        assertEquals("3410", new KeystoreCipher().decrypt("card:1", sealed));
    }

    @Test
    public void rejectsValuesMovedToAnotherKey() throws Exception {
        String sealed = cipher.encrypt("card:1", "3410");
        assertThrows(AEADBadTagException.class, () -> cipher.decrypt("card:2", sealed));
    }
}
