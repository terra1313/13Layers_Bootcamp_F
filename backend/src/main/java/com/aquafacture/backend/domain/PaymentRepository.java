package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    Optional<Payment> findByIdAndTenantId(UUID id, UUID tenantId);

    List<Payment> findByTenantIdOrderByPaymentDateDesc(UUID tenantId);

    List<Payment> findByTenantIdAndInvoiceIdOrderByPaymentDateDesc(UUID tenantId, UUID invoiceId);

    List<Payment> findByTenantIdAndPaymentDateBetween(UUID tenantId, LocalDate from, LocalDate to);

    Optional<Payment> findByTenantIdAndReceiptNumber(UUID tenantId, String receiptNumber);

    @Query("""
            select coalesce(sum(p.amount), 0) from Payment p
            where p.tenantId = :tenantId
              and p.paymentDate between :from and :to
            """)
    BigDecimal sumAmountByTenantIdAndPaymentDateBetween(@Param("tenantId") UUID tenantId,
                                                        @Param("from") LocalDate from,
                                                        @Param("to") LocalDate to);
}
