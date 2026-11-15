package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.domain.MeterStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Objets de transfert du module « Compteurs ».
 */
public final class MeterDtos {

    private MeterDtos() {
    }

    public record MeterSummary(
            UUID id,
            String serialNumber,
            String type,
            Integer diameterMm,
            LocalDate installationDate,
            LocalDate lastMaintenanceDate,
            LocalDate nextMaintenanceDate,
            MeterStatus status,
            UUID consumerId,
            String consumerName,
            BigDecimal lastIndex,
            Instant createdAt
    ) {
    }

    public record MeterRequest(
            String serialNumber,
            String type,
            Integer diameterMm,
            LocalDate installationDate,
            LocalDate lastMaintenanceDate,
            LocalDate nextMaintenanceDate,
            MeterStatus status,
            UUID consumerId
    ) {
    }

    public record MaintenanceRequest(LocalDate date, String note) {
    }
}
