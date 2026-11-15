package com.aquafacture.backend.web;

import com.aquafacture.backend.common.web.PageResponse;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.pdf.InvoicePdfService;
import com.aquafacture.backend.service.InvoiceService;
import com.aquafacture.backend.service.SettingsService;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.InvoiceDtos;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Module « Factures » : création, modification, mise en paiement, annulation et impression.
 */
@RestController
@RequestMapping("/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;
    private final SettingsService settingsService;
    private final InvoicePdfService invoicePdfService;
    private final TenantRepository tenantRepository;

    public InvoiceController(InvoiceService invoiceService,
                             SettingsService settingsService,
                             InvoicePdfService invoicePdfService,
                             TenantRepository tenantRepository) {
        this.invoiceService = invoiceService;
        this.settingsService = settingsService;
        this.invoicePdfService = invoicePdfService;
        this.tenantRepository = tenantRepository;
    }

    @GetMapping
    public PageResponse<InvoiceDtos.InvoiceSummary> list(
            @RequestParam(required = false) InvoiceStatus status,
            @RequestParam(required = false) UUID consumerId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return PageResponse.from(invoiceService.list(status, consumerId, from, to,
                PageRequest.of(page, Math.min(size, 200), Sort.by("issueDate").descending())),
                summary -> summary);
    }

    @GetMapping("/{id}")
    public InvoiceDtos.InvoiceDetail get(@PathVariable UUID id) {
        return invoiceService.get(id);
    }

    @PostMapping
    public ResponseEntity<InvoiceDtos.InvoiceDetail> create(@RequestBody InvoiceDtos.InvoiceRequest request) {
        return ResponseEntity.status(201).body(invoiceService.create(request));
    }

    @PutMapping("/{id}")
    public InvoiceDtos.InvoiceDetail update(@PathVariable UUID id,
                                            @RequestBody InvoiceDtos.InvoiceRequest request) {
        return invoiceService.update(id, request);
    }

    /** Passe la facture « à payer » : elle reçoit son numéro définitif. */
    @PostMapping("/{id}/issue")
    public InvoiceDtos.InvoiceDetail issue(@PathVariable UUID id) {
        return invoiceService.issue(id);
    }

    @PostMapping("/{id}/cancel")
    public InvoiceDtos.InvoiceDetail cancel(@PathVariable UUID id,
                                            @RequestBody(required = false) InvoiceDtos.StatusChangeRequest request) {
        return invoiceService.cancel(id, request == null ? null : request.reason());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        invoiceService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /** Facture imprimable au format PDF. */
    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@PathVariable UUID id) {
        InvoiceDtos.InvoiceDetail invoice = invoiceService.get(id);
        TenantSettings settings = settingsService.getOrCreate();
        Tenant tenant = tenantRepository.findById(TenantContext.require())
                .orElseThrow(() -> new com.aquafacture.backend.common.exception.BusinessException(
                        "Organisation introuvable.", 404));

        byte[] pdf = invoicePdfService.renderInvoice(invoice, tenant, settings);

        String fileName = "facture-" + (invoice.number() == null ? invoice.id() : invoice.number()) + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
