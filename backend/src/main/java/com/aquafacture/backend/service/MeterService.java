package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.Meter;
import com.aquafacture.backend.domain.MeterRepository;
import com.aquafacture.backend.domain.MeterStatus;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.MeterDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Gestion des compteurs d'eau et de leur historique d'entretien.
 */
@Service
public class MeterService {

    private final MeterRepository meterRepository;
    private final ConsumerRepository consumerRepository;
    private final ReadingRepository readingRepository;
    private final AuditService auditService;

    public MeterService(MeterRepository meterRepository,
                        ConsumerRepository consumerRepository,
                        ReadingRepository readingRepository,
                        AuditService auditService) {
        this.meterRepository = meterRepository;
        this.consumerRepository = consumerRepository;
        this.readingRepository = readingRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<MeterDtos.MeterSummary> list() {
        UUID tenantId = TenantContext.require();
        return meterRepository.findByTenantIdOrderBySerialNumberAsc(tenantId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public MeterDtos.MeterSummary get(UUID id) {
        return toSummary(requireMeter(id));
    }

    @Transactional
    public MeterDtos.MeterSummary create(MeterDtos.MeterRequest request) {
        UUID tenantId = TenantContext.require();
        if (request.serialNumber() == null || request.serialNumber().isBlank()) {
            throw new BusinessException("Le numéro de série du compteur est obligatoire.");
        }
        if (meterRepository.findByTenantIdAndSerialNumber(tenantId, request.serialNumber().trim()).isPresent()) {
            throw new BusinessException("Ce numéro de compteur existe déjà.", 409);
        }

        Meter meter = new Meter();
        applyRequest(meter, request, tenantId);
        Meter saved = meterRepository.save(meter);
        auditService.log("CREATE", "METER", saved.getId(), "Ajout du compteur " + saved.getSerialNumber());
        return toSummary(saved);
    }

    @Transactional
    public MeterDtos.MeterSummary update(UUID id, MeterDtos.MeterRequest request) {
        UUID tenantId = TenantContext.require();
        Meter meter = requireMeter(id);

        if (request.serialNumber() != null && !request.serialNumber().isBlank()
                && !request.serialNumber().equalsIgnoreCase(meter.getSerialNumber())) {
            if (meterRepository.findByTenantIdAndSerialNumber(tenantId, request.serialNumber().trim()).isPresent()) {
                throw new BusinessException("Ce numéro de compteur existe déjà.", 409);
            }
        }

        applyRequest(meter, request, tenantId);
        Meter saved = meterRepository.save(meter);
        auditService.log("UPDATE", "METER", saved.getId(), "Modification du compteur " + saved.getSerialNumber());
        return toSummary(saved);
    }

    /** Enregistre une opération d'entretien du compteur. */
    @Transactional
    public MeterDtos.MeterSummary registerMaintenance(UUID id, MeterDtos.MaintenanceRequest request) {
        Meter meter = requireMeter(id);
        java.time.LocalDate date = request != null && request.date() != null
                ? request.date()
                : java.time.LocalDate.now();
        meter.setLastMaintenanceDate(date);
        // Prochain entretien préventif proposé six mois plus tard.
        meter.setNextMaintenanceDate(date.plusMonths(6));
        meter.setStatus(MeterStatus.ACTIVE);
        Meter saved = meterRepository.save(meter);
        auditService.log("MAINTENANCE", "METER", saved.getId(),
                "Entretien du compteur " + saved.getSerialNumber()
                        + (request == null || request.note() == null ? "" : " : " + request.note()));
        return toSummary(saved);
    }

    @Transactional
    public void delete(UUID id) {
        Meter meter = requireMeter(id);
        boolean attached = consumerRepository.findByTenantIdAndMeterId(meter.getTenantId(), meter.getId()).isPresent();
        if (attached) {
            throw new BusinessException(
                    "Ce compteur est attribué à un consommateur : détachez-le avant de le supprimer.", 409);
        }
        boolean used = readingRepository.findByTenantIdAndMeterIdOrderByReadingDateDesc(
                meter.getTenantId(), meter.getId()).stream().findAny().isPresent();
        if (used) {
            throw new BusinessException("Ce compteur possède des relevés : il ne peut pas être supprimé.", 409);
        }
        meterRepository.delete(meter);
        auditService.log("DELETE", "METER", id, "Suppression du compteur " + meter.getSerialNumber());
    }

    // ------------------------------------------------------------------ Interne

    private Meter requireMeter(UUID id) {
        UUID tenantId = TenantContext.require();
        return meterRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Compteur introuvable.", 404));
    }

    private void applyRequest(Meter meter, MeterDtos.MeterRequest request, UUID tenantId) {
        if (request.serialNumber() != null && !request.serialNumber().isBlank()) {
            meter.setSerialNumber(request.serialNumber().trim());
        }
        if (request.type() != null && !request.type().isBlank()) {
            meter.setType(request.type().trim());
        }
        meter.setDiameterMm(request.diameterMm());
        meter.setInstallationDate(request.installationDate());
        meter.setLastMaintenanceDate(request.lastMaintenanceDate());
        meter.setNextMaintenanceDate(request.nextMaintenanceDate());
        if (request.status() != null) {
            meter.setStatus(request.status());
        }

        if (request.consumerId() != null) {
            Consumer consumer = consumerRepository.findByIdAndTenantId(request.consumerId(), tenantId)
                    .orElseThrow(() -> new BusinessException("Consommateur introuvable.", 404));
            consumer.setMeter(meter);
            consumerRepository.save(consumer);
        }
    }

    private MeterDtos.MeterSummary toSummary(Meter meter) {
        BigDecimal lastIndex = null;
        List<Reading> readings = readingRepository.findByTenantIdAndMeterIdOrderByReadingDateDesc(
                meter.getTenantId(), meter.getId());
        if (!readings.isEmpty()) {
            lastIndex = readings.get(0).getCurrentIndex();
        }

        Consumer attached = consumerRepository
                .findByTenantIdAndMeterId(meter.getTenantId(), meter.getId())
                .orElse(null);

        return new MeterDtos.MeterSummary(
                meter.getId(),
                meter.getSerialNumber(),
                meter.getType(),
                meter.getDiameterMm(),
                meter.getInstallationDate(),
                meter.getLastMaintenanceDate(),
                meter.getNextMaintenanceDate(),
                meter.getStatus(),
                attached != null ? attached.getId() : null,
                attached != null ? attached.getFullName() : null,
                lastIndex,
                meter.getCreatedAt());
    }
}
