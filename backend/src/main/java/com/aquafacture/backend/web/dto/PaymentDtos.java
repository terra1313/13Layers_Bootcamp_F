package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.domain.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Objets de transfert du module « Encaissements ».
 */
public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record PaymentSummary(
            UUID id,
            UUID invoiceId,
            String invoiceNumber,
            String consumerName,
            String receiptNumber,
            BigDecimal amount,
            LocalDate paymentDate,
            PaymentMethod method,
            String reference,
            String notes,
            Instant createdAt
    ) {
    }

    public record PaymentRequest(
            UUID invoiceId,
            BigDecimal amount,
            LocalDate paymentDate,
            PaymentMethod method,
            String reference,
            String notes
    ) {
    }
}
