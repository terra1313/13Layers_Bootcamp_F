package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.InvoiceLineType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Objets de transfert du module « Factures ».
 */
public final class InvoiceDtos {

    private InvoiceDtos() {
    }

    public record InvoiceSummary(
            UUID id,
            String number,
            UUID consumerId,
            String consumerName,
            InvoiceStatus status,
            LocalDate issueDate,
            LocalDate dueDate,
            BigDecimal consumption,
            BigDecimal totalAmount,
            BigDecimal amountPaid,
            BigDecimal balance,
            int penaltyPeriods,
            BigDecimal penaltyAmount,
            int daysOverdue
    ) {
    }

    public record InvoiceLineDto(
            UUID id,
            InvoiceLineType type,
            String designation,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
            int sortOrder
    ) {
    }

    public record InvoiceDetail(
            UUID id,
            String number,
            InvoiceStatus status,
            UUID consumerId,
            String consumerCode,
            String consumerName,
            String consumerPhone,
            String consumerAddress,
            String consumerDistrict,
            UUID meterId,
            String meterSerialNumber,
            UUID readingId,
            LocalDate periodStart,
            LocalDate periodEnd,
            BigDecimal previousIndex,
            BigDecimal currentIndex,
            BigDecimal consumption,
            BigDecimal unitPrice,
            BigDecimal consumptionAmount,
            BigDecimal fixedFee,
            BigDecimal maintenanceFee,
            BigDecimal discount,
            BigDecimal taxRate,
            BigDecimal taxAmount,
            BigDecimal penaltyRate,
            int penaltyPeriods,
            BigDecimal penaltyAmount,
            BigDecimal subtotal,
            BigDecimal totalAmount,
            BigDecimal amountPaid,
            BigDecimal balance,
            LocalDate issueDate,
            LocalDate dueDate,
            int daysOverdue,
            String notes,
            List<InvoiceLineDto> lines,
            List<PaymentDtos.PaymentSummary> payments,
            Instant createdAt
    ) {
    }

    /**
     * Création / modification d'une facture. Lorsque {@code readingId} est renseigné, la
     * consommation et les index sont repris du relevé ; sinon ils sont saisis manuellement.
     */
    public record InvoiceRequest(
            UUID consumerId,
            UUID readingId,
            LocalDate issueDate,
            LocalDate dueDate,
            BigDecimal consumption,
            BigDecimal previousIndex,
            BigDecimal currentIndex,
            BigDecimal unitPrice,
            BigDecimal fixedFee,
            BigDecimal maintenanceFee,
            BigDecimal discount,
            BigDecimal taxRate,
            String notes
    ) {
    }

    public record StatusChangeRequest(String reason) {
    }
}
