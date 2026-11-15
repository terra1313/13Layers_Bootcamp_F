package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceLine;
import com.aquafacture.backend.domain.InvoiceLineType;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.Meter;
import com.aquafacture.backend.domain.Payment;
import com.aquafacture.backend.domain.PaymentRepository;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.InvoiceDtos;
import com.aquafacture.backend.web.dto.PaymentDtos;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

/**
 * Cœur métier de la facturation : création, modification, émission et suivi des factures.
 */
@Service
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final ConsumerRepository consumerRepository;
    private final ReadingRepository readingRepository;
    private final PaymentRepository paymentRepository;
    private final TenantSettingsRepository settingsRepository;
    private final SettingsService settingsService;
    private final PenaltyService penaltyService;
    private final AuditService auditService;

    public InvoiceService(InvoiceRepository invoiceRepository,
                          ConsumerRepository consumerRepository,
                          ReadingRepository readingRepository,
                          PaymentRepository paymentRepository,
                          TenantSettingsRepository settingsRepository,
                          SettingsService settingsService,
                          PenaltyService penaltyService,
                          AuditService auditService) {
        this.invoiceRepository = invoiceRepository;
        this.consumerRepository = consumerRepository;
        this.readingRepository = readingRepository;
        this.paymentRepository = paymentRepository;
        this.settingsRepository = settingsRepository;
        this.settingsService = settingsService;
        this.penaltyService = penaltyService;
        this.auditService = auditService;
    }

    // ------------------------------------------------------------------ Lecture

    @Transactional(readOnly = true)
    public Page<InvoiceDtos.InvoiceSummary> list(InvoiceStatus status,
                                                  UUID consumerId,
                                                  LocalDate from,
                                                  LocalDate to,
                                                  Pageable pageable) {
        UUID tenantId = TenantContext.require();
        LocalDate today = LocalDate.now();
        TenantSettings settings = settingsService.getOrCreate();

        Specification<Invoice> filter = (root, query, cb) -> {
            List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (consumerId != null) {
                predicates.add(cb.equal(root.get("consumer").get("id"), consumerId));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("issueDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("issueDate"), to));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };

        Page<Invoice> page = invoiceRepository.findAll(filter, pageable);
        return page.map(invoice -> toSummary(invoice, settings, today));
    }

    @Transactional(readOnly = true)
    public InvoiceDtos.InvoiceDetail get(UUID id) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));
        return toDetail(invoice, settingsService.getOrCreate(), LocalDate.now());
    }

    // ------------------------------------------------------------------ Écriture

    @Transactional
    public InvoiceDtos.InvoiceDetail create(InvoiceDtos.InvoiceRequest request) {
        UUID tenantId = TenantContext.require();
        TenantSettings settings = settingsService.getOrCreate();

        Consumer consumer = consumerRepository.findByIdAndTenantId(request.consumerId(), tenantId)
                .orElseThrow(() -> new BusinessException("Consommateur introuvable.", 404));
        if (consumer.getStatus() != com.aquafacture.backend.domain.ConsumerStatus.ACTIVE) {
            throw new BusinessException("Impossible de facturer un consommateur non actif.");
        }

        Invoice invoice = new Invoice();
        invoice.setConsumer(consumer);

        applyRequest(invoice, request, consumer, settings);

        invoice.setStatus(InvoiceStatus.DRAFT);
        invoice.setIssueDate(invoice.getIssueDate() == null ? LocalDate.now() : invoice.getIssueDate());
        invoice.setDueDate(invoice.getDueDate() == null
                ? invoice.getIssueDate().plusDays(settings.getPaymentDelayDays())
                : invoice.getDueDate());

        applyAmounts(invoice, settings);
        invoice.setAmountPaid(BigDecimal.ZERO);
        invoice.setBalance(invoice.getTotalAmount());
        invoice.setPenaltyPeriods(0);
        invoice.setPenaltyAmount(BigDecimal.ZERO);

        buildLines(invoice, settings);

        Invoice saved = invoiceRepository.save(invoice);
        auditService.log("CREATE", "INVOICE", saved.getId(), "Création de la facture " + saved.getNumber());
        return toDetail(saved, settings, LocalDate.now());
    }

    @Transactional
    public InvoiceDtos.InvoiceDetail update(UUID id, InvoiceDtos.InvoiceRequest request) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));

        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new BusinessException("Seule une facture en brouillon peut être modifiée. "
                    + "Annulez la facture si nécessaire.");
        }

        Consumer consumer = consumerRepository.findByIdAndTenantId(request.consumerId(), tenantId)
                .orElseThrow(() -> new BusinessException("Consommateur introuvable.", 404));

        TenantSettings settings = settingsService.getOrCreate();
        applyRequest(invoice, request, consumer, settings);
        applyAmounts(invoice, settings);
        invoice.setBalance(invoice.getTotalAmount().subtract(invoice.getAmountPaid()));
        buildLines(invoice, settings);

        Invoice saved = invoiceRepository.save(invoice);
        auditService.log("UPDATE", "INVOICE", saved.getId(), "Modification de la facture " + saved.getNumber());
        return toDetail(saved, settings, LocalDate.now());
    }

    /** Passe une facture « à payer » : elle est numérotée et devient non modifiable. */
    @Transactional
    public InvoiceDtos.InvoiceDetail issue(UUID id) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));

        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new BusinessException("Seule une facture en brouillon peut être mise en paiement.");
        }
        if (invoice.getLines().isEmpty()) {
            throw new BusinessException("Une facture sans ligne ne peut pas être émise.");
        }

        TenantSettings settings = settingsService.getOrCreate();
        invoice.setNumber(nextInvoiceNumber(settings, invoice.getIssueDate()));
        invoice.setStatus(InvoiceStatus.PENDING_PAYMENT);
        if (invoice.getDueDate() == null) {
            invoice.setDueDate(invoice.getIssueDate().plusDays(settings.getPaymentDelayDays()));
        }
        applyAmounts(invoice, settings);
        invoice.setBalance(invoice.getTotalAmount().subtract(invoice.getAmountPaid()));

        Invoice saved = invoiceRepository.save(invoice);
        auditService.log("ISSUE", "INVOICE", saved.getId(), "Facture mise à payer : " + saved.getNumber());
        return toDetail(saved, settings, LocalDate.now());
    }

    @Transactional
    public InvoiceDtos.InvoiceDetail cancel(UUID id, String reason) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));

        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new BusinessException("Une facture payée ne peut pas être annulée.");
        }
        invoice.setStatus(InvoiceStatus.CANCELLED);
        if (reason != null && !reason.isBlank()) {
            invoice.setNotes((invoice.getNotes() == null ? "" : invoice.getNotes() + " | ")
                    + "Annulation : " + reason.trim());
        }

        Invoice saved = invoiceRepository.save(invoice);
        auditService.log("CANCEL", "INVOICE", saved.getId(), "Annulation de la facture " + saved.getNumber());
        return toDetail(saved, settingsService.getOrCreate(), LocalDate.now());
    }

    @Transactional
    public void delete(UUID id) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));

        if (invoice.getStatus() != InvoiceStatus.DRAFT && invoice.getStatus() != InvoiceStatus.CANCELLED) {
            throw new BusinessException("Seules les factures en brouillon ou annulées peuvent être supprimées.");
        }
        invoiceRepository.delete(invoice);
        auditService.log("DELETE", "INVOICE", id, "Suppression de la facture " + invoice.getNumber());
    }

    // ------------------------------------------------------------------ Actualisation des impayés

    /**
     * Recalcule les pénalités et bascule en « impayée » toutes les factures dont la date
     * limite est dépassée. Appelé quotidiennement et avant l'établissement des rapports.
     */
    @Transactional
    public int refreshOverdue(UUID tenantId, LocalDate today) {
        List<Invoice> candidates = invoiceRepository.findOverdueCandidates(tenantId, today);
        if (candidates.isEmpty()) {
            return 0;
        }
        TenantSettings settings = settingsRepository.findByTenantId(tenantId).orElse(null);
        if (settings == null) {
            return 0;
        }

        int updated = 0;
        for (Invoice invoice : candidates) {
            PenaltyService.PenaltyResult result = penaltyService.compute(invoice, settings, today);
            invoice.setPenaltyPeriods(result.periods());
            invoice.setPenaltyAmount(result.penaltyAmount());
            invoice.setTotalAmount(result.netTotal());
            invoice.setBalance(result.balance());
            if (invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT) {
                invoice.setStatus(InvoiceStatus.OVERDUE);
            }
            updated++;
        }
        invoiceRepository.saveAll(candidates);
        return updated;
    }

    // ------------------------------------------------------------------ Calculs

    private void applyRequest(Invoice invoice,
                              InvoiceDtos.InvoiceRequest request,
                              Consumer consumer,
                              TenantSettings settings) {
        invoice.setIssueDate(request.issueDate() != null ? request.issueDate() : invoice.getIssueDate());
        invoice.setDueDate(request.dueDate() != null ? request.dueDate() : invoice.getDueDate());

        BigDecimal consumption = request.consumption();
        BigDecimal previousIndex = request.previousIndex();
        BigDecimal currentIndex = request.currentIndex();

        if (request.readingId() != null) {
            Reading reading = readingRepository.findByIdAndTenantId(request.readingId(), consumer.getTenantId())
                    .orElseThrow(() -> new BusinessException("Relevé introuvable.", 404));
            if (reading.getMeter() != null && consumer.getMeter() != null
                    && !reading.getMeter().getId().equals(consumer.getMeter().getId())) {
                throw new BusinessException("Le relevé ne correspond pas au compteur du consommateur.");
            }
            invoice.setReading(reading);
            consumption = reading.getConsumption();
            previousIndex = reading.getPreviousIndex();
            currentIndex = reading.getCurrentIndex();
            invoice.setPeriodStart(reading.getPeriodStart());
            invoice.setPeriodEnd(reading.getPeriodEnd());
        }

        if (consumption == null) {
            consumption = BigDecimal.ZERO;
        }
        if (consumption.signum() < 0) {
            throw new BusinessException("La consommation ne peut pas être négative.");
        }

        BigDecimal minimum = settings.getMinimumBillableConsumption();
        if (minimum.signum() > 0 && consumption.compareTo(minimum) < 0) {
            consumption = minimum;
        }
        invoice.setConsumption(consumption);
        invoice.setPreviousIndex(previousIndex);
        invoice.setCurrentIndex(currentIndex);

        invoice.setUnitPrice(request.unitPrice() != null ? request.unitPrice() : settings.getUnitPrice());
        invoice.setFixedFee(request.fixedFee() != null ? request.fixedFee() : settings.getFixedFee());
        invoice.setMaintenanceFee(request.maintenanceFee() != null
                ? request.maintenanceFee() : settings.getMeterMaintenanceFee());
        invoice.setDiscount(request.discount() != null ? request.discount() : settings.getDiscountAmount());
        invoice.setTaxRate(request.taxRate() != null ? request.taxRate() : settings.getTaxRate());
        invoice.setNotes(request.notes());
    }

    private void applyAmounts(Invoice invoice, TenantSettings settings) {
        BigDecimal consumptionAmount = invoice.getConsumption()
                .multiply(invoice.getUnitPrice())
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal subtotal = consumptionAmount
                .add(invoice.getFixedFee())
                .add(invoice.getMaintenanceFee())
                .subtract(invoice.getDiscount());
        if (subtotal.signum() < 0) {
            subtotal = BigDecimal.ZERO;
        }
        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);

        BigDecimal taxAmount = subtotal
                .multiply(invoice.getTaxRate())
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        invoice.setConsumptionAmount(consumptionAmount);
        invoice.setSubtotal(subtotal);
        invoice.setTaxAmount(taxAmount);
        invoice.setPenaltyRate(settings.getPenaltyRate());
        invoice.setTotalAmount(subtotal.add(taxAmount));
        invoice.setBalance(invoice.getTotalAmount().subtract(invoice.getAmountPaid() == null
                ? BigDecimal.ZERO : invoice.getAmountPaid()));
    }

    private void buildLines(Invoice invoice, TenantSettings settings) {
        invoice.clearLines();

        int order = 0;
        invoice.addLine(line(InvoiceLineType.CONSUMPTION,
                "Consommation d'eau (" + invoice.getConsumption().stripTrailingZeros().toPlainString()
                        + " " + settings.getWaterUnitLabel() + ")",
                invoice.getConsumption(), invoice.getUnitPrice(), invoice.getConsumptionAmount(), order++));

        if (invoice.getFixedFee().signum() != 0) {
            invoice.addLine(line(InvoiceLineType.FIXED_FEE, "Redevance fixe de desserte",
                    BigDecimal.ONE, invoice.getFixedFee(), invoice.getFixedFee(), order++));
        }
        if (invoice.getMaintenanceFee().signum() != 0) {
            invoice.addLine(line(InvoiceLineType.MAINTENANCE, "Frais d'entretien du compteur",
                    BigDecimal.ONE, invoice.getMaintenanceFee(), invoice.getMaintenanceFee(), order++));
        }
        if (invoice.getDiscount().signum() != 0) {
            invoice.addLine(line(InvoiceLineType.DISCOUNT, "Remise accordée",
                    BigDecimal.ONE, invoice.getDiscount().negate(), invoice.getDiscount().negate(), order++));
        }
        if (invoice.getTaxAmount().signum() != 0) {
            String label = settings.getTaxLabel() == null || settings.getTaxLabel().isBlank()
                    ? "Taxe" : settings.getTaxLabel();
            invoice.addLine(line(InvoiceLineType.TAX, label + " (" + invoice.getTaxRate().toPlainString() + " %)",
                    BigDecimal.ONE, invoice.getTaxAmount(), invoice.getTaxAmount(), order++));
        }
    }

    private static InvoiceLine line(InvoiceLineType type, String designation, BigDecimal quantity,
                                     BigDecimal unitPrice, BigDecimal amount, int order) {
        InvoiceLine line = new InvoiceLine();
        line.setType(type);
        line.setDesignation(designation);
        line.setQuantity(quantity);
        line.setUnitPrice(unitPrice);
        line.setAmount(amount);
        line.setSortOrder(order);
        return line;
    }

    /** Génère le prochain numéro de facture : PRÉFIXE-ANNÉE-SÉQUENCE. */
    private String nextInvoiceNumber(TenantSettings settings, LocalDate issueDate) {
        TenantSettings locked = settingsRepository.findByTenantIdForUpdate(settings.getTenantId())
                .orElse(settings);
        long sequence = locked.getNextInvoiceSequence();
        locked.setNextInvoiceSequence(sequence + 1);
        settingsRepository.save(locked);
        return "%s-%d-%04d".formatted(locked.getInvoicePrefix(), YearMonth.from(issueDate).getYear(), sequence);
    }

    // ------------------------------------------------------------------ Mapping

    private InvoiceDtos.InvoiceSummary toSummary(Invoice invoice, TenantSettings settings, LocalDate today) {
        PenaltyService.PenaltyResult penalty = penaltyService.compute(invoice, settings, today);
        Consumer consumer = invoice.getConsumer();
        return new InvoiceDtos.InvoiceSummary(
                invoice.getId(),
                invoice.getNumber(),
                consumer != null ? consumer.getId() : null,
                consumer != null ? consumer.getFullName() : null,
                invoice.getStatus(),
                invoice.getIssueDate(),
                invoice.getDueDate(),
                invoice.getConsumption(),
                penalty.netTotal(),
                invoice.getAmountPaid(),
                penalty.balance(),
                penalty.periods(),
                penalty.penaltyAmount(),
                penalty.daysOverdue());
    }

    private InvoiceDtos.InvoiceDetail toDetail(Invoice invoice, TenantSettings settings, LocalDate today) {
        PenaltyService.PenaltyResult penalty = penaltyService.compute(invoice, settings, today);
        Consumer consumer = invoice.getConsumer();
        Meter meter = consumer != null ? consumer.getMeter() : null;

        List<InvoiceDtos.InvoiceLineDto> lines = invoice.getLines().stream()
                .map(line -> new InvoiceDtos.InvoiceLineDto(line.getId(), line.getType(), line.getDesignation(),
                        line.getQuantity(), line.getUnitPrice(), line.getAmount(), line.getSortOrder()))
                .toList();

        List<PaymentDtos.PaymentSummary> payments = paymentRepository
                .findByTenantIdAndInvoiceIdOrderByPaymentDateDesc(invoice.getTenantId(), invoice.getId())
                .stream()
                .map(payment -> new PaymentDtos.PaymentSummary(payment.getId(), invoice.getId(),
                        invoice.getNumber(), consumer != null ? consumer.getFullName() : null,
                        payment.getReceiptNumber(), payment.getAmount(), payment.getPaymentDate(),
                        payment.getMethod(), payment.getReference(), payment.getNotes(), payment.getCreatedAt()))
                .toList();

        return new InvoiceDtos.InvoiceDetail(
                invoice.getId(),
                invoice.getNumber(),
                invoice.getStatus(),
                consumer != null ? consumer.getId() : null,
                consumer != null ? consumer.getCode() : null,
                consumer != null ? consumer.getFullName() : null,
                consumer != null ? consumer.getPhone() : null,
                consumer != null ? consumer.getAddress() : null,
                consumer != null ? consumer.getDistrict() : null,
                meter != null ? meter.getId() : null,
                meter != null ? meter.getSerialNumber() : null,
                invoice.getReading() != null ? invoice.getReading().getId() : null,
                invoice.getPeriodStart(),
                invoice.getPeriodEnd(),
                invoice.getPreviousIndex(),
                invoice.getCurrentIndex(),
                invoice.getConsumption(),
                invoice.getUnitPrice(),
                invoice.getConsumptionAmount(),
                invoice.getFixedFee(),
                invoice.getMaintenanceFee(),
                invoice.getDiscount(),
                invoice.getTaxRate(),
                invoice.getTaxAmount(),
                invoice.getPenaltyRate(),
                penalty.periods(),
                penalty.penaltyAmount(),
                penalty.baseTotal(),
                penalty.netTotal(),
                invoice.getAmountPaid(),
                penalty.balance(),
                invoice.getIssueDate(),
                invoice.getDueDate(),
                penalty.daysOverdue(),
                invoice.getNotes(),
                lines,
                payments,
                invoice.getCreatedAt());
    }

    /** Recalcule les montants d'une facture à partir des règlements enregistrés. */
    @Transactional
    public Invoice recomputeAfterPayment(UUID invoiceId) {
        UUID tenantId = TenantContext.require();
        Invoice invoice = invoiceRepository.findByIdAndTenantId(invoiceId, tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));

        BigDecimal paid = paymentRepository.findByTenantIdAndInvoiceIdOrderByPaymentDateDesc(tenantId, invoiceId)
                .stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        invoice.setAmountPaid(paid);
        if (paid.compareTo(invoice.getTotalAmount()) >= 0) {
            invoice.setStatus(InvoiceStatus.PAID);
        } else if (invoice.getStatus() == InvoiceStatus.PAID) {
            invoice.setStatus(InvoiceStatus.PENDING_PAYMENT);
        }
        invoice.setBalance(invoice.getTotalAmount().subtract(paid));
        return invoiceRepository.save(invoice);
    }
}
