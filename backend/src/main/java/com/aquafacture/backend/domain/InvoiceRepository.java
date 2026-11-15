package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvoiceRepository extends JpaRepository<Invoice, UUID>, JpaSpecificationExecutor<Invoice> {

    Optional<Invoice> findByIdAndTenantId(UUID id, UUID tenantId);

    Optional<Invoice> findByTenantIdAndNumber(UUID tenantId, String number);

    List<Invoice> findByTenantIdOrderByIssueDateDescNumberDesc(UUID tenantId);

    List<Invoice> findByTenantIdAndStatus(UUID tenantId, InvoiceStatus status);

    List<Invoice> findByTenantIdAndConsumerId(UUID tenantId, UUID consumerId);

    List<Invoice> findByTenantIdAndIssueDateBetween(UUID tenantId, LocalDate from, LocalDate to);

    @Query("""
            select i from Invoice i
            where i.tenantId = :tenantId
              and i.status <> com.aquafacture.backend.domain.InvoiceStatus.CANCELLED
              and i.dueDate < :today
            """)
    List<Invoice> findOverdueCandidates(@Param("tenantId") UUID tenantId, @Param("today") LocalDate today);

    @Query("""
            select sum(i.totalAmount) from Invoice i
            where i.tenantId = :tenantId
              and i.status <> com.aquafacture.backend.domain.InvoiceStatus.CANCELLED
              and i.issueDate between :from and :to
            """)
    BigDecimal sumTotalAmount(@Param("tenantId") UUID tenantId,
                              @Param("from") LocalDate from,
                              @Param("to") LocalDate to);

    @Query("""
            select sum(i.totalAmount - i.amountPaid) from Invoice i
            where i.tenantId = :tenantId
              and i.status in (com.aquafacture.backend.domain.InvoiceStatus.PENDING_PAYMENT,
                               com.aquafacture.backend.domain.InvoiceStatus.OVERDUE)
            """)
    BigDecimal sumOutstandingBalance(@Param("tenantId") UUID tenantId);

    @Query("""
            select sum(i.consumption) from Invoice i
            where i.tenantId = :tenantId and i.issueDate between :from and :to
            """)
    BigDecimal sumConsumption(@Param("tenantId") UUID tenantId,
                              @Param("from") LocalDate from,
                              @Param("to") LocalDate to);

    long countByTenantId(UUID tenantId);

    long countByTenantIdAndStatus(UUID tenantId, InvoiceStatus status);

    long countByTenantIdAndConsumerId(UUID tenantId, UUID consumerId);

    boolean existsByTenantIdAndReadingId(UUID tenantId, UUID readingId);
}
