package app.kiiro.ledger;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.regex.PatternSyntaxException;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class PaymentRule {

    static final String MATCHED = "matched";

    private static final int MAX_TEXT_LENGTH = 600;

    final String packageName;
    final String paymentToolId;
    final boolean enabled;
    private final Pattern include;
    private final Pattern exclude;
    private final Pattern amount;
    private final Pattern item;

    PaymentRule(JSONObject rule) {
        packageName = rule.optString("packageName");
        paymentToolId = rule.optString("paymentToolId");
        enabled = rule.optBoolean("enabled");
        include = compile("條件", rule.optString("includePattern"));
        exclude = compile("排除", rule.optString("excludePattern"));
        amount = compile("金額", rule.optString("amountPattern"));
        item = compile("項目", rule.optString("itemPattern"));
    }

    static final class Match {

        final String status;
        final double amount;
        final String item;

        Match(String status, double amount, String item) {
            this.status = status;
            this.amount = amount;
            this.item = item;
        }
    }

    Match find(String notification) {
        String text = notification.substring(0, Math.min(notification.length(), MAX_TEXT_LENGTH));
        if (!include.matcher(text).find()) return new Match("not-included", 0, "");
        if (!exclude.pattern().isEmpty() && exclude.matcher(text).find()) return new Match("excluded", 0, "");
        double value = parseAmount(capture(amount, text));
        if (!(value > 0)) return new Match("no-amount", 0, "");
        return new Match(MATCHED, value, item.pattern().isEmpty() ? "" : capture(item, text));
    }

    static List<PaymentRule> parse(String json) throws JSONException {
        JSONArray items = new JSONArray(json);
        List<PaymentRule> rules = new ArrayList<>();
        for (int index = 0; index < items.length(); index++) rules.add(new PaymentRule(items.getJSONObject(index)));
        return rules;
    }

    private static Pattern compile(String label, String pattern) {
        try {
            return Pattern.compile(pattern);
        } catch (PatternSyntaxException invalid) {
            throw new IllegalArgumentException(label + "正則格式不正確", invalid);
        }
    }

    private static String capture(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        if (!matcher.find()) return "";
        for (int group = 1; group <= matcher.groupCount(); group++) {
            if (matcher.group(group) != null) return matcher.group(group).trim();
        }
        return matcher.group().trim();
    }

    private static double parseAmount(String text) {
        try {
            return Double.parseDouble(text.replace(",", ""));
        } catch (NumberFormatException notANumber) {
            return 0;
        }
    }
}
