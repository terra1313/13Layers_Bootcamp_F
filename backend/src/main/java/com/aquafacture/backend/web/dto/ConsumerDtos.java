package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.domain.ConsumerStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Objets de transfert du module « Consommateurs ».
 */
public final class ConsumerDtos {

    private ConsumerDtos() {
    }

    public record ConsumerSummary(
            UUID id,
            String code,
            String firstName,
            String lastName,
            String fullName,
            String phone,
            String email,
            String address,
            String district,
            LocalDate connectionDate,
            ConsumerStatus status,
            UUID meterId,
            String meterSerialNumber,
            BigDecimal lastIndex,
            BigDecimal lastConsumption,
            BigDecimal outstandingBalance,
            long invoiceCount,
            Instant createdAt
    ) {
    }

    public record ConsumerRequest(
            String code,
            String firstName,
            String lastName,
            String phone,
            String email,
            String address,
            String district,
            LocalDate connectionDate,
            UUID meterId,
            ConsumerStatus status,
            String notes
    ) {
    }

    public record ConsumerDetail(
            ConsumerSummary consumer,
            String notes,
            UUID tenantId
    ) {
    }
}
