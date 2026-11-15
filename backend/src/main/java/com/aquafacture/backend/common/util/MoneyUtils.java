package com.aquafacture.backend.common.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.Locale;

/**
 * Formatage des montants et des quantités.
 *
 * <p>Le Franc CFA (XOF) n'a pas de subdivision en centimes : les montants sont donc
 * arrondis à l'unité et affichés avec un séparateur de milliers.</p>
 */
public final class MoneyUtils {

    private MoneyUtils() {
    }

    /** Formate un montant avec la devise : « 125 000 FCFA ». */
    public static String format(BigDecimal amount, String currency) {
        if (amount == null) {
            amount = BigDecimal.ZERO;
        }
        NumberFormat format = NumberFormat.getInstance(Locale.FRANCE);
        format.setGroupingUsed(true);
        format.setMinimumFractionDigits(0);
        format.setMaximumFractionDigits(0);
        return format.format(amount.setScale(0, RoundingMode.HALF_UP)) + " " + (currency == null ? "" : currency);
    }

    /** Formate un montant sans devise. */
    public static String formatAmount(BigDecimal amount) {
        if (amount == null) {
            amount = BigDecimal.ZERO;
        }
        NumberFormat format = NumberFormat.getInstance(Locale.FRANCE);
        format.setGroupingUsed(true);
        format.setMinimumFractionDigits(0);
        format.setMaximumFractionDigits(0);
        return format.format(amount.setScale(0, RoundingMode.HALF_UP));
    }

    /** Formate une quantité (jusqu'à deux décimales, sans zéros inutiles). */
    public static String formatQuantity(BigDecimal quantity) {
        if (quantity == null) {
            return "0";
        }
        return quantity.stripTrailingZeros().toPlainString();
    }

    /** Formate un pourcentage : « 2 % ». */
    public static String formatPercent(BigDecimal rate) {
        if (rate == null) {
            return "0 %";
        }
        return rate.stripTrailingZeros().toPlainString() + " %";
    }
}
