package app.kiiro.ledger;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class PaymentRuleTest {

    private static String read(String path) throws Exception {
        return new String(Files.readAllBytes(Paths.get("../../" + path)), StandardCharsets.UTF_8);
    }

    private static JSONObject patterns() throws Exception {
        return new JSONObject(read("src/features/payment-notifications/presets.json")).getJSONObject("patterns");
    }

    @Test
    public void readsTheSameTextsAsTheWebApp() throws Exception {
        PaymentRule rule = new PaymentRule(patterns());
        JSONArray texts = new JSONArray(read("test/payment-texts.json"));
        for (int index = 0; index < texts.length(); index++) {
            JSONObject expected = texts.getJSONObject(index);
            String text = expected.getString("text");
            PaymentRule.Match match = rule.find(text);
            assertEquals(text, expected.getString("status"), match.status);
            assertEquals(text, expected.optDouble("amount", 0), match.amount, 0.001);
            assertEquals(text, expected.optString("item"), match.item);
        }
    }

    @Test
    public void usesTheWholeMatchWithoutAGroup() throws Exception {
        JSONObject patterns = patterns().put("amountPattern", "\\d+").put("itemPattern", "便當");
        PaymentRule.Match match = new PaymentRule(patterns).find("付款 90 便當");
        assertEquals(90, match.amount, 0);
        assertEquals("便當", match.item);
    }

    @Test
    public void rejectsInvalidPatterns() throws Exception {
        String rules = new JSONArray().put(patterns().put("amountPattern", "(")).toString();
        assertThrows(IllegalArgumentException.class, () -> PaymentRule.parse(rules));
    }
}
