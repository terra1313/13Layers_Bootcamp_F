package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.Payment;
import com.aquafacture.backend.domain.PaymentRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.PaymentDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

/**
 * Gestion des encaissements et des reçus.
 */
@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;
    private final TenantSettingsRepository settingsRepository;
    private final InvoiceService invoiceService;
    private final AuditService auditService;

    public PaymentService(PaymentRepository paymentRepository,
                           InvoiceRepository invoiceRepository,
                           TenantSettingsRepository settingsRepository,
                           InvoiceService invoiceService,
                           AuditService auditService) {
        this.paymentRepository = paymentRepository;
        this.invoiceRepository = invoiceRepository;
        this.settingsRepository = settingsRepository;
        this.invoiceService = invoiceService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<PaymentDtos.PaymentSummary> list(UUID invoiceId, LocalDate from, LocalDate to) {
        UUID tenantId = TenantContext.require();
        List<Payment> payments;
        if (invoiceId != null) {
            payments = paymentRepository.findByTenantIdAndInvoiceIdOrderByPaymentDateDesc(tenantId, invoiceId);
        } else if (from != null && to != null) {
            payments = paymentRepository.findByTenantIdAndPaymentDateBetween(tenantId, from, to);
        } else {
            payments = paymentRepository.findByTenantIdOrderByPaymentDateDesc(tenantId);
        }
        return payments.stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public PaymentDtos.PaymentSummary get(UUID id) {
        UUID tenantId = TenantContext.require();
        Payment payment = paymentRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Règlement introuvable.", 404));
        return toSummary(payment);
    }

    @Transactional
    public PaymentDtos.PaymentSummary create(PaymentDtos.PaymentRequest request) {
        UUID tenantId = TenantContext.require();

        Invoice invoice = invoiceRepository.findByIdAndTenantId(request.invoiceId(), tenantId)
                .orElseThrow(() -> new BusinessException("Facture introuvable.", 404));
        if (invoice.getStatus() == InvoiceStatus.DRAFT) {
            throw new BusinessException("Une facture en brouillon ne peut pas recevoir de règlement.");
        }
        if (invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new BusinessException("Une facture annulée ne peut pas recevoir de règlement.");
        }

        BigDecimal amount = request.amount();
        if (amount == null || amount.signum() <= 0) {
            throw new BusinessException("Le montant du règlement doit être supérieur à zéro.");
        }
        BigDecimal balance = invoice.getTotalAmount().subtract(invoice.getAmountPaid());
        if (amount.compareTo(balance) > 0) {
            throw new BusinessException("Le règlement dépasse le solde restant dû de " + balance + ".");
        }

        Payment payment = new Payment();
        payment.setInvoice(invoice);
        payment.setAmount(amount);
        payment.setPaymentDate(request.paymentDate() != null ? request.paymentDate() : LocalDate.now());
        payment.setMethod(request.method() != null ? request.method() : com.aquafacture.backend.domain.PaymentMethod.CASH);
        payment.setReference(request.reference());
        payment.setNotes(request.notes());
        payment.setReceiptNumber(nextReceiptNumber(invoice.getIssueDate() == null
                ? payment.getPaymentDate() : invoice.getIssueDate()));

        Payment saved = paymentRepository.save(payment);
        invoiceService.recomputeAfterPayment(invoice.getId());

        auditService.log("CREATE", "PAYMENT", saved.getId(),
                "Encaissement " + saved.getReceiptNumber() + " de " + amount + " sur la facture "
                        + invoice.getNumber());
        return toSummary(saved);
    }

    @Transactional
    public void delete(UUID id) {
        UUID tenantId = TenantContext.require();
        Payment payment = paymentRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Règlement introuvable.", 404));
        UUID invoiceId = payment.getInvoice().getId();
        paymentRepository.delete(payment);
        invoiceService.recomputeAfterPayment(invoiceId);
        auditService.log("DELETE", "PAYMENT", id, "Suppression du règlement " + payment.getReceiptNumber());
    }

    // ------------------------------------------------------------------ Interne

    private String nextReceiptNumber(LocalDate referenceDate) {
        TenantSettings settings = settingsRepository
                .findByTenantIdForUpdate(TenantContext.require())
                .orElse(null);
        long sequence = settings == null ? paymentRepository.count() + 1 : settings.getNextReceiptSequence();
        if (settings != null) {
            settings.setNextReceiptSequence(sequence + 1);
            settingsRepository.save(settings);
        }
        return "%s-%d-%04d".formatted(settings == null ? "REC" : settings.getReceiptPrefix(),
                YearMonth.from(referenceDate).getYear(), sequence);
    }

    private PaymentDtos.PaymentSummary toSummary(Payment payment) {
        Invoice invoice = payment.getInvoice();
        return new PaymentDtos.PaymentSummary(
                payment.getId(),
                invoice != null ? invoice.getId() : null,
                invoice != null ? invoice.getNumber() : null,
                invoice != null && invoice.getConsumer() != null ? invoice.getConsumer().getFullName() : null,
                payment.getReceiptNumber(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getMethod(),
                payment.getReference(),
                payment.getNotes(),
                payment.getCreatedAt());
    }
}
