package com.aquafacture.backend.service;

import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.ConsumerStatus;
import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.MeterRepository;
import com.aquafacture.backend.domain.Payment;
import com.aquafacture.backend.domain.PaymentRepository;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.ReportDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Production des rapports de consommation et des statistiques du tableau de bord.
 */
@Service
public class ReportService {

    private final InvoiceRepository invoiceRepository;
    private final ConsumerRepository consumerRepository;
    private final MeterRepository meterRepository;
    private final ReadingRepository readingRepository;
    private final PaymentRepository paymentRepository;
    private final InvoiceService invoiceService;

    public ReportService(InvoiceRepository invoiceRepository,
                          ConsumerRepository consumerRepository,
                          MeterRepository meterRepository,
                          ReadingRepository readingRepository,
                          PaymentRepository paymentRepository,
                          InvoiceService invoiceService) {
        this.invoiceRepository = invoiceRepository;
        this.consumerRepository = consumerRepository;
        this.meterRepository = meterRepository;
        this.readingRepository = readingRepository;
        this.paymentRepository = paymentRepository;
        this.invoiceService = invoiceService;
    }

    // ------------------------------------------------------------------ Rapports

    /** Consommation mensuelle détaillée, consommateur par consommateur. */
    @Transactional(readOnly = true)
    public List<ReportDtos.ConsumerMonthlyConsumption> monthlyConsumption(int year, int month) {
        UUID tenantId = TenantContext.require();
        YearMonth period = YearMonth.of(year, month);
        LocalDate from = period.atDay(1);
        LocalDate to = period.atEndOfMonth();

        List<Invoice> invoices = invoiceRepository.findByTenantIdAndIssueDateBetween(tenantId, from, to)
                .stream()
                .filter(invoice -> invoice.getStatus() != InvoiceStatus.CANCELLED)
                .toList();

        Map<UUID, List<Invoice>> byConsumer = new LinkedHashMap<>();
        for (Invoice invoice : invoices) {
            if (invoice.getConsumer() != null) {
                byConsumer.computeIfAbsent(invoice.getConsumer().getId(), key -> new ArrayList<>()).add(invoice);
            }
        }

        List<ReportDtos.ConsumerMonthlyConsumption> result = new ArrayList<>();
        for (Map.Entry<UUID, List<Invoice>> entry : byConsumer.entrySet()) {
            List<Invoice> consumerInvoices = entry.getValue();
            Consumer consumer = consumerInvoices.get(0).getConsumer();

            BigDecimal consumption = sum(consumerInvoices, invoice -> invoice.getConsumption());
            BigDecimal billed = sum(consumerInvoices, invoice -> invoice.getTotalAmount());
            BigDecimal paid = sum(consumerInvoices, invoice -> invoice.getAmountPaid());
            BigDecimal balance = billed.subtract(paid);

            LocalDate periodStart = consumerInvoices.stream()
                    .map(Invoice::getPeriodStart).filter(java.util.Objects::nonNull)
                    .min(Comparator.naturalOrder()).orElse(from);
            LocalDate periodEnd = consumerInvoices.stream()
                    .map(Invoice::getPeriodEnd).filter(java.util.Objects::nonNull)
                    .max(Comparator.naturalOrder()).orElse(to);

            result.add(new ReportDtos.ConsumerMonthlyConsumption(
                    consumer.getId(),
                    consumer.getCode(),
                    consumer.getFullName(),
                    year,
                    month,
                    consumption,
                    billed,
                    paid,
                    balance,
                    periodStart,
                    periodEnd));
        }

        result.sort(Comparator.comparing(ReportDtos.ConsumerMonthlyConsumption::consumption).reversed());
        return result;
    }

    /** Rapport global de consommation sur une période, avec le détail par consommateur. */
    @Transactional(readOnly = true)
    public ReportDtos.GlobalConsumptionReport consumptionByClient(LocalDate from, LocalDate to) {
        UUID tenantId = TenantContext.require();
        LocalDate start = from != null ? from : LocalDate.now().withDayOfYear(1);
        LocalDate end = to != null ? to : LocalDate.now();

        List<Invoice> invoices = invoiceRepository.findByTenantIdAndIssueDateBetween(tenantId, start, end)
                .stream()
                .filter(invoice -> invoice.getStatus() != InvoiceStatus.CANCELLED)
                .toList();

        Map<UUID, List<Invoice>> byConsumer = new LinkedHashMap<>();
        for (Invoice invoice : invoices) {
            if (invoice.getConsumer() != null) {
                byConsumer.computeIfAbsent(invoice.getConsumer().getId(), key -> new ArrayList<>()).add(invoice);
            }
        }

        List<ReportDtos.ConsumerConsumptionReport> consumers = new ArrayList<>();
        BigDecimal totalConsumption = BigDecimal.ZERO;
        BigDecimal totalBilled = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;

        for (Map.Entry<UUID, List<Invoice>> entry : byConsumer.entrySet()) {
            List<Invoice> consumerInvoices = entry.getValue();
            Consumer consumer = consumerInvoices.get(0).getConsumer();

            BigDecimal consumption = sum(consumerInvoices, invoice -> invoice.getConsumption());
            BigDecimal billed = sum(consumerInvoices, invoice -> invoice.getTotalAmount());
            BigDecimal paid = sum(consumerInvoices, invoice -> invoice.getAmountPaid());

            long months = Math.max(1, java.time.temporal.ChronoUnit.MONTHS.between(
                    YearMonth.from(start), YearMonth.from(end)) + 1);
            BigDecimal average = consumption.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);

            long readingsCount = readingRepository
                    .findByTenantIdOrderByReadingDateDesc(tenantId).stream()
                    .filter(reading -> reading.getConsumer() != null
                            && consumer.getId().equals(reading.getConsumer().getId()))
                    .count();

            consumers.add(new ReportDtos.ConsumerConsumptionReport(
                    consumer.getId(),
                    consumer.getCode(),
                    consumer.getFullName(),
                    consumer.getDistrict(),
                    consumer.getMeter() != null ? consumer.getMeter().getSerialNumber() : null,
                    consumption,
                    billed,
                    paid,
                    billed.subtract(paid),
                    average,
                    consumerInvoices.size(),
                    readingsCount));

            totalConsumption = totalConsumption.add(consumption);
            totalBilled = totalBilled.add(billed);
            totalPaid = totalPaid.add(paid);
        }

        consumers.sort(Comparator.comparing(ReportDtos.ConsumerConsumptionReport::totalConsumption).reversed());

        BigDecimal averagePerConsumer = consumers.isEmpty()
                ? BigDecimal.ZERO
                : totalConsumption.divide(BigDecimal.valueOf(consumers.size()), 2, RoundingMode.HALF_UP);

        return new ReportDtos.GlobalConsumptionReport(
                start,
                end,
                consumers.size(),
                invoices.size(),
                totalConsumption,
                totalBilled,
                totalPaid,
                totalBilled.subtract(totalPaid),
                averagePerConsumer,
                consumers);
    }

    // ------------------------------------------------------------------ Tableau de bord

    // La consolidation met à jour les impayés et les pénalités : transaction en écriture.
    @Transactional
    public ReportDtos.DashboardSummary dashboard() {
        UUID tenantId = TenantContext.require();
        LocalDate today = LocalDate.now();
        YearMonth currentMonth = YearMonth.from(today);
        YearMonth previousMonth = currentMonth.minusMonths(1);

        // Actualise les impayés et pénalités avant de consolider les chiffres.
        invoiceService.refreshOverdue(tenantId, today);

        List<Consumer> consumers = consumerRepository.findByTenantIdOrderByLastNameAscFirstNameAsc(tenantId);
        long activeConsumers = consumers.stream()
                .filter(consumer -> consumer.getStatus() == ConsumerStatus.ACTIVE).count();
        long blockedConsumers = consumers.stream()
                .filter(consumer -> consumer.getStatus() == ConsumerStatus.BLOCKED).count();

        List<Invoice> allInvoices = invoiceRepository.findByTenantIdOrderByIssueDateDescNumberDesc(tenantId)
                .stream()
                .filter(invoice -> invoice.getStatus() != InvoiceStatus.CANCELLED)
                .toList();

        long invoicesToPay = allInvoices.stream()
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT).count();
        long overdueInvoices = allInvoices.stream()
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.OVERDUE).count();
        long paidInvoices = allInvoices.stream()
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.PAID).count();

        BigDecimal billedAmount = sum(allInvoices, Invoice::getTotalAmount);
        BigDecimal collectedAmount = sum(allInvoices, Invoice::getAmountPaid);
        BigDecimal outstandingAmount = allInvoices.stream()
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT
                        || invoice.getStatus() == InvoiceStatus.OVERDUE)
                .map(invoice -> invoice.getTotalAmount().subtract(invoice.getAmountPaid()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal penaltyAmount = sum(allInvoices, Invoice::getPenaltyAmount);

        BigDecimal currentConsumption = consumptionOf(allInvoices, currentMonth);
        BigDecimal previousConsumption = consumptionOf(allInvoices, previousMonth);
        double variation = 0;
        if (previousConsumption.signum() != 0) {
            variation = currentConsumption.subtract(previousConsumption)
                    .divide(previousConsumption, 4, RoundingMode.HALF_UP)
                    .doubleValue() * 100;
        }

        BigDecimal collectionRate = billedAmount.signum() == 0
                ? BigDecimal.ZERO
                : collectedAmount.divide(billedAmount, 4, RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP);

        return new ReportDtos.DashboardSummary(
                consumers.size(),
                activeConsumers,
                blockedConsumers,
                meterRepository.countByTenantId(tenantId),
                allInvoices.size(),
                invoicesToPay,
                overdueInvoices,
                paidInvoices,
                billedAmount,
                collectedAmount,
                outstandingAmount,
                penaltyAmount,
                sum(allInvoices, Invoice::getConsumption),
                currentConsumption,
                previousConsumption,
                variation,
                collectionRate,
                monthlyTrend(allInvoices, currentMonth.minusMonths(11)),
                statusBreakdown(allInvoices),
                topConsumers(allInvoices, currentMonth));
    }

    private List<ReportDtos.MonthlyPoint> monthlyTrend(List<Invoice> invoices, YearMonth start) {
        List<ReportDtos.MonthlyPoint> trend = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            YearMonth period = start.plusMonths(i);
            List<Invoice> monthly = invoices.stream()
                    .filter(invoice -> invoice.getIssueDate() != null
                            && YearMonth.from(invoice.getIssueDate()).equals(period))
                    .toList();

            trend.add(new ReportDtos.MonthlyPoint(
                    period.toString(),
                    monthly.size(),
                    sum(monthly, Invoice::getTotalAmount),
                    sum(monthly, Invoice::getAmountPaid),
                    sum(monthly, Invoice::getConsumption)));
        }
        return trend;
    }

    private List<ReportDtos.StatusSlice> statusBreakdown(List<Invoice> invoices) {
        Map<InvoiceStatus, List<Invoice>> grouped = new EnumMap<>(InvoiceStatus.class);
        for (Invoice invoice : invoices) {
            grouped.computeIfAbsent(invoice.getStatus(), key -> new ArrayList<>()).add(invoice);
        }
        List<ReportDtos.StatusSlice> slices = new ArrayList<>();
        for (InvoiceStatus status : InvoiceStatus.values()) {
            List<Invoice> group = grouped.get(status);
            if (group == null) {
                continue;
            }
            slices.add(new ReportDtos.StatusSlice(status, group.size(), sum(group, Invoice::getTotalAmount)));
        }
        return slices;
    }

    private List<ReportDtos.TopConsumer> topConsumers(List<Invoice> invoices, YearMonth period) {
        Map<UUID, List<Invoice>> grouped = new LinkedHashMap<>();
        for (Invoice invoice : invoices) {
            if (invoice.getIssueDate() != null && YearMonth.from(invoice.getIssueDate()).equals(period)
                    && invoice.getConsumer() != null) {
                grouped.computeIfAbsent(invoice.getConsumer().getId(), key -> new ArrayList<>()).add(invoice);
            }
        }

        List<ReportDtos.TopConsumer> top = new ArrayList<>();
        grouped.forEach((consumerId, group) -> {
            Consumer consumer = group.get(0).getConsumer();
            BigDecimal consumption = sum(group, Invoice::getConsumption);
            BigDecimal billed = sum(group, Invoice::getTotalAmount);
            BigDecimal balance = group.stream()
                    .map(invoice -> invoice.getTotalAmount().subtract(invoice.getAmountPaid()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            top.add(new ReportDtos.TopConsumer(consumerId, consumer.getCode(), consumer.getFullName(),
                    consumption, billed, balance));
        });

        top.sort(Comparator.comparing(ReportDtos.TopConsumer::consumption).reversed());
        return top.stream().limit(10).toList();
    }

    // ------------------------------------------------------------------ Utilitaires

    private static BigDecimal consumptionOf(List<Invoice> invoices, YearMonth period) {
        return invoices.stream()
                .filter(invoice -> invoice.getIssueDate() != null
                        && YearMonth.from(invoice.getIssueDate()).equals(period))
                .map(Invoice::getConsumption)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static <T> BigDecimal sum(List<T> items, java.util.function.Function<T, BigDecimal> extractor) {
        return items.stream()
                .map(extractor)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
