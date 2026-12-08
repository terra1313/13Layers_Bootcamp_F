package com.aquafacture.backend.service;

import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.TenantSettings;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Moteur de calcul des pénalités de retard.
 *
 * <p>Règle appliquée : l'administrateur définit un montant fixe par organisation.
 * Dès que la date limite de paiement est dépassée, ce montant est dû pour le mois
 * courant, puis une fois à chaque nouvelle échéance mensuelle. Le champ
 * {@code periods} du résultat compte ces mois de retard.</p>
 *
 * <p>Exemple (montant fixe de 1 000 FCFA) : une facture dont la date limite est le
 * 15 janvier et réglée le 20 janvier supporte 1 000 FCFA ; réglée le 20 mars,
 * elle supporte 3 000 FCFA (janvier, février et mars).</p>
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

        int daysOverdue = 0;
        int monthsOverdue = 0;
        BigDecimal penaltyAmount = BigDecimal.ZERO;

        boolean eligible = invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT
                || invoice.getStatus() == InvoiceStatus.OVERDUE;

        if (eligible && invoice.getDueDate() != null) {
            daysOverdue = (int) ChronoUnit.DAYS.between(invoice.getDueDate(), today);
            if (daysOverdue > 0) {
                // Le premier mois de retard est dû dès le lendemain de l'échéance.
                monthsOverdue = (int) ChronoUnit.MONTHS.between(invoice.getDueDate(), today) + 1;
                BigDecimal fixedAmount = settings.getPenaltyMonthlyAmount();
                if (fixedAmount != null && fixedAmount.signum() > 0) {
                    penaltyAmount = fixedAmount.multiply(BigDecimal.valueOf(monthsOverdue));
                }
            }
        }

        BigDecimal netTotal = baseTotal.add(penaltyAmount);
        BigDecimal balance = netTotal.subtract(invoice.getAmountPaid());

        return new PenaltyResult(daysOverdue, monthsOverdue, penaltyAmount, baseTotal, netTotal, balance);
    }

    /** Montant de la facture hors pénalité (sous-total + taxe). */
    public BigDecimal baseTotal(Invoice invoice) {
        BigDecimal subtotal = invoice.getSubtotal() == null ? BigDecimal.ZERO : invoice.getSubtotal();
        BigDecimal tax = invoice.getTaxAmount() == null ? BigDecimal.ZERO : invoice.getTaxAmount();
        return subtotal.add(tax);
    }
}
