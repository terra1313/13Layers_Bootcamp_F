package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface InvoiceLineRepository extends JpaRepository<InvoiceLine, UUID> {

    List<InvoiceLine> findByInvoiceIdOrderBySortOrderAsc(UUID invoiceId);

    List<InvoiceLine> findByTenantIdAndInvoiceId(UUID tenantId, UUID invoiceId);

    void deleteByInvoiceId(UUID invoiceId);
}
