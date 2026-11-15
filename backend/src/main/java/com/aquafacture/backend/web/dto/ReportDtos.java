package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.domain.InvoiceStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Objets de transfert du module « Rapports » et « Tableau de bord ».
 */
public final class ReportDtos {

    private ReportDtos() {
    }

    /** Compteurs clés du tableau de bord. */
    public record DashboardSummary(
            long totalConsumers,
            long activeConsumers,
            long blockedConsumers,
            long totalMeters,
            long totalInvoices,
            long invoicesToPay,
            long overdueInvoices,
            long paidInvoices,
            BigDecimal billedAmount,
            BigDecimal collectedAmount,
            BigDecimal outstandingAmount,
            BigDecimal penaltyAmount,
            BigDecimal totalConsumption,
            BigDecimal consumptionCurrentMonth,
            BigDecimal consumptionPreviousMonth,
            double consumptionVariation,
            BigDecimal collectionRate,
            List<MonthlyPoint> monthlyTrend,
            List<StatusSlice> statusBreakdown,
            List<TopConsumer> topConsumers
    ) {
    }

    /** Point d'une série mensuelle (facturation et consommation). */
    public record MonthlyPoint(
            String month,
            long invoiceCount,
            BigDecimal billedAmount,
            BigDecimal collectedAmount,
            BigDecimal consumption
    ) {
    }

    /** Répartition des factures par statut. */
    public record StatusSlice(InvoiceStatus status, long count, BigDecimal amount) {
    }

    /** Consommateur volontaire (forte consommation ou meilleur recouvrement). */
    public record TopConsumer(
            UUID consumerId,
            String code,
            String name,
            BigDecimal consumption,
            BigDecimal billedAmount,
            BigDecimal balance
    ) {
    }

    /** Consommation mensuelle détaillée d'un consommateur. */
    public record ConsumerMonthlyConsumption(
            UUID consumerId,
            String code,
            String consumerName,
            int year,
            int month,
            BigDecimal consumption,
            BigDecimal billedAmount,
            BigDecimal paidAmount,
            BigDecimal balance,
            LocalDate periodStart,
            LocalDate periodEnd
    ) {
    }

    /** Consommation cumulée d'un consommateur sur une période. */
    public record ConsumerConsumptionReport(
            UUID consumerId,
            String code,
            String consumerName,
            String district,
            String meterSerialNumber,
            BigDecimal totalConsumption,
            BigDecimal totalBilled,
            BigDecimal totalPaid,
            BigDecimal totalBalance,
            BigDecimal averageMonthlyConsumption,
            long invoiceCount,
            long readingsCount
    ) {
    }

    /** Rapport global de consommation de l'organisation. */
    public record GlobalConsumptionReport(
            LocalDate from,
            LocalDate to,
            long consumerCount,
            long invoiceCount,
            BigDecimal totalConsumption,
            BigDecimal totalBilled,
            BigDecimal totalCollected,
            BigDecimal totalOutstanding,
            BigDecimal averageConsumptionPerConsumer,
            List<ConsumerConsumptionReport> consumers
    ) {
    }
}
