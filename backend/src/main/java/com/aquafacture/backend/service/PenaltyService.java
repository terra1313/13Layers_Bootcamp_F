package com.aquafacture.backend.service;

import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.PenaltyBase;
import com.aquafacture.backend.domain.TenantSettings;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Moteur de calcul des pénalités de retard.
 *
 * <p>Règle appliquée : à partir de la date limite de paiement, chaque période complète de
 * {@code penaltyPeriodDays} jours (10 jours par défaut) déclenchent un palier de pénalité
 * correspondant à {@code penaltyRate} % de la base de calcul. La base est soit le montant
 * total de la facture, soit le solde restant dû, selon le réglage
 * {@link PenaltyBase}. Le nombre de paliers peut être plafonné par
 * {@code penaltyMaxPeriods}.</p>
 *
 * <p>Exemple (2 % par palier de 10 jours, base « solde restant dû ») : une facture de
 * 10 000 FCFA dont la date limite est dépassée de 25 jours tombe en retard de 2 périodes,
 * soit une pénalité de 200 FCFA (2 × 2 % × 10 000).</p>
 */
@Service
public class PenaltyService {

    /** Résultat du calcul de pénalité pour une facture à une date donnée. */
    public record PenaltyResult(
            int daysOverdue,
            int periods,
            BigDecimal penaltyAmount,
            BigDecimal baseTotal,
            BigDecimal netTotal,
            BigDecimal balance
    ) {

        public boolean hasPenalty() {
            return periods > 0 && penaltyAmount.signum() > 0;
        }
    }

    /**
     * Calcule la pénalité applicable à une facture à la date {@code today}.
     */
    public PenaltyResult compute(Invoice invoice, TenantSettings settings, LocalDate today) {
        BigDecimal baseTotal = baseTotal(invoice);
        BigDecimal balanceBeforePenalty = baseTotal.subtract(invoice.getAmountPaid());
        if (balanceBeforePenalty.signum() < 0) {
            balanceBeforePenalty = BigDecimal.ZERO;
        }

        int daysOverdue = 0;
        int periods = 0;
        BigDecimal penaltyAmount = BigDecimal.ZERO;

        boolean eligible = invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT
                || invoice.getStatus() == InvoiceStatus.OVERDUE;

        if (eligible && invoice.getDueDate() != null) {
            daysOverdue = (int) ChronoUnit.DAYS.between(invoice.getDueDate(), today);
            if (daysOverdue > 0) {
                int periodDays = Math.max(1, settings.getPenaltyPeriods());
                periods = daysOverdue / periodDays;
                Integer maxPeriods = settings.getPenaltyMaxPeriods();
                if (maxPeriods != null) {
                    periods = Math.min(periods, maxPeriods);
                }
                if (periods > 0) {
                    BigDecimal base = settings.getPenaltyBase() == PenaltyBase.TOTAL
                            ? baseTotal
                            : balanceBeforePenalty;
                    BigDecimal rate = settings.getPenaltyRate().divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP);
                    penaltyAmount = base.multiply(rate)
                            .multiply(BigDecimal.valueOf(periods))
                            .setScale(2, RoundingMode.HALF_UP);
                }
            }
        }

        BigDecimal netTotal = baseTotal.add(penaltyAmount);
        BigDecimal balance = netTotal.subtract(invoice.getAmountPaid());

        return new PenaltyResult(daysOverdue, periods, penaltyAmount, baseTotal, netTotal, balance);
    }

    /** Montant de la facture hors pénalité (sous-total + taxe). */
    public BigDecimal baseTotal(Invoice invoice) {
        BigDecimal subtotal = invoice.getSubtotal() == null ? BigDecimal.ZERO : invoice.getSubtotal();
        BigDecimal tax = invoice.getTaxAmount() == null ? BigDecimal.ZERO : invoice.getTaxAmount();
        return subtotal.add(tax);
    }
}
