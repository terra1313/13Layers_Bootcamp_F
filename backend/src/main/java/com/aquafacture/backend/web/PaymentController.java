package com.aquafacture.backend.web;

import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.pdf.ReceiptPdfService;
import com.aquafacture.backend.service.PaymentService;
import com.aquafacture.backend.service.SettingsService;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.PaymentDtos;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Module « Encaissements » : enregistrement des règlements et impression des reçus.
 */
@RestController
@RequestMapping("/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final SettingsService settingsService;
    private final ReceiptPdfService receiptPdfService;
    private final TenantRepository tenantRepository;

    public PaymentController(PaymentService paymentService,
                             SettingsService settingsService,
                             ReceiptPdfService receiptPdfService,
                             TenantRepository tenantRepository) {
        this.paymentService = paymentService;
        this.settingsService = settingsService;
        this.receiptPdfService = receiptPdfService;
        this.tenantRepository = tenantRepository;
    }

    @GetMapping
    public List<PaymentDtos.PaymentSummary> list(
            @RequestParam(required = false) UUID invoiceId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return paymentService.list(invoiceId, from, to);
    }

    @GetMapping("/{id}")
    public PaymentDtos.PaymentSummary get(@PathVariable UUID id) {
        return paymentService.get(id);
    }

    @PostMapping
    public ResponseEntity<PaymentDtos.PaymentSummary> create(@RequestBody PaymentDtos.PaymentRequest request) {
        return ResponseEntity.status(201).body(paymentService.create(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        paymentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /** Reçu de règlement imprimable au format PDF. */
    @GetMapping(value = "/{id}/receipt", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> receipt(@PathVariable UUID id) {
        PaymentDtos.PaymentSummary payment = paymentService.get(id);
        TenantSettings settings = settingsService.getOrCreate();
        Tenant tenant = tenantRepository.findById(TenantContext.require())
                .orElseThrow(() -> new com.aquafacture.backend.common.exception.BusinessException(
                        "Organisation introuvable.", 404));

        byte[] pdf = receiptPdfService.renderReceipt(payment, tenant, settings);
        String fileName = "recu-" + payment.receiptNumber() + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
