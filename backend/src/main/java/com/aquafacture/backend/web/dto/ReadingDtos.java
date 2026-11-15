package com.aquafacture.backend.web.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Objets de transfert du module « Relevés d'index ».
 */
public final class ReadingDtos {

    private ReadingDtos() {
    }

    public record ReadingSummary(
            UUID id,
            UUID meterId,
            String meterSerialNumber,
            UUID consumerId,
            String consumerName,
            BigDecimal previousIndex,
            BigDecimal currentIndex,
            BigDecimal consumption,
            LocalDate periodStart,
            LocalDate periodEnd,
            LocalDate readingDate,
            String notes,
            Instant createdAt
    ) {
    }

    public record ReadingRequest(
            UUID meterId,
            UUID consumerId,
            BigDecimal previousIndex,
            BigDecimal currentIndex,
            LocalDate periodStart,
            LocalDate periodEnd,
            LocalDate readingDate,
            String notes
    ) {
    }
}
