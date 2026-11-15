package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.Meter;
import com.aquafacture.backend.domain.MeterRepository;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.ReadingDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Gestion des relevés d'index. La consommation est calculée automatiquement comme la
 * différence entre l'index actuel et l'index précédent.
 */
@Service
public class ReadingService {

    private final ReadingRepository readingRepository;
    private final MeterRepository meterRepository;
    private final ConsumerRepository consumerRepository;
    private final InvoiceRepository invoiceRepository;
    private final AuditService auditService;

    public ReadingService(ReadingRepository readingRepository,
                          MeterRepository meterRepository,
                          ConsumerRepository consumerRepository,
                          InvoiceRepository invoiceRepository,
                          AuditService auditService) {
        this.readingRepository = readingRepository;
        this.meterRepository = meterRepository;
        this.consumerRepository = consumerRepository;
        this.invoiceRepository = invoiceRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ReadingDtos.ReadingSummary> list(UUID meterId, UUID consumerId) {
        UUID tenantId = TenantContext.require();
        List<Reading> readings;
        if (meterId != null) {
            readings = readingRepository.findByTenantIdAndMeterIdOrderByReadingDateDesc(tenantId, meterId);
        } else if (consumerId != null) {
            readings = readingRepository.findByTenantIdOrderByReadingDateDesc(tenantId).stream()
                    .filter(reading -> reading.getConsumer() != null
                            && consumerId.equals(reading.getConsumer().getId()))
                    .toList();
        } else {
            readings = readingRepository.findByTenantIdOrderByReadingDateDesc(tenantId);
        }
        return readings.stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public ReadingDtos.ReadingSummary get(UUID id) {
        return toSummary(requireReading(id));
    }

    @Transactional
    public ReadingDtos.ReadingSummary create(ReadingDtos.ReadingRequest request) {
        UUID tenantId = TenantContext.require();
        Meter meter = meterRepository.findByIdAndTenantId(request.meterId(), tenantId)
                .orElseThrow(() -> new BusinessException("Compteur introuvable.", 404));

        BigDecimal previousIndex = request.previousIndex() != null ? request.previousIndex() : BigDecimal.ZERO;
        BigDecimal currentIndex = request.currentIndex() != null ? request.currentIndex() : BigDecimal.ZERO;
        if (currentIndex.compareTo(previousIndex) < 0) {
            throw new BusinessException("L'index actuel ne peut pas être inférieur à l'index précédent.");
        }

        LocalDate periodEnd = request.periodEnd() != null ? request.periodEnd() : LocalDate.now();
        LocalDate periodStart = request.periodStart() != null ? request.periodStart() : periodEnd.withDayOfMonth(1);

        boolean duplicate = readingRepository
                .findByTenantIdAndMeterIdOrderByReadingDateDesc(tenantId, meter.getId()).stream()
                .anyMatch(reading -> reading.getPeriodEnd().equals(periodEnd));
        if (duplicate) {
            throw new BusinessException("Un relevé existe déjà pour ce compteur sur la période indiquée.", 409);
        }

        Reading reading = new Reading();
        reading.setMeter(meter);
        reading.setPreviousIndex(previousIndex);
        reading.setCurrentIndex(currentIndex);
        reading.setConsumption(currentIndex.subtract(previousIndex).setScale(2, java.math.RoundingMode.HALF_UP));
        reading.setPeriodStart(periodStart);
        reading.setPeriodEnd(periodEnd);
        reading.setReadingDate(request.readingDate() != null ? request.readingDate() : periodEnd);
        reading.setNotes(request.notes());

        if (request.consumerId() != null) {
            Consumer consumer = consumerRepository.findByIdAndTenantId(request.consumerId(), tenantId)
                    .orElseThrow(() -> new BusinessException("Consommateur introuvable.", 404));
            reading.setConsumer(consumer);
        } else {
            consumerRepository.findByTenantIdAndMeterId(tenantId, meter.getId())
                    .ifPresent(reading::setConsumer);
        }

        Reading saved = readingRepository.save(reading);
        auditService.log("CREATE", "READING", saved.getId(),
                "Relevé du compteur " + meter.getSerialNumber() + " : " + saved.getConsumption() + " m³");
        return toSummary(saved);
    }

    @Transactional
    public ReadingDtos.ReadingSummary update(UUID id, ReadingDtos.ReadingRequest request) {
        Reading reading = requireReading(id);
        UUID tenantId = TenantContext.require();

        BigDecimal previousIndex = request.previousIndex() != null ? request.previousIndex() : reading.getPreviousIndex();
        BigDecimal currentIndex = request.currentIndex() != null ? request.currentIndex() : reading.getCurrentIndex();
        if (currentIndex.compareTo(previousIndex) < 0) {
            throw new BusinessException("L'index actuel ne peut pas être inférieur à l'index précédent.");
        }

        reading.setPreviousIndex(previousIndex);
        reading.setCurrentIndex(currentIndex);
        reading.setConsumption(currentIndex.subtract(previousIndex).setScale(2, java.math.RoundingMode.HALF_UP));
        if (request.periodStart() != null) {
            reading.setPeriodStart(request.periodStart());
        }
        if (request.periodEnd() != null) {
            reading.setPeriodEnd(request.periodEnd());
        }
        if (request.readingDate() != null) {
            reading.setReadingDate(request.readingDate());
        }
        reading.setNotes(request.notes());

        Reading saved = readingRepository.save(reading);
        auditService.log("UPDATE", "READING", saved.getId(), "Modification du relevé");
        return toSummary(saved);
    }

    @Transactional
    public void delete(UUID id) {
        Reading reading = requireReading(id);
        boolean invoiced = invoiceRepository.existsByTenantIdAndReadingId(TenantContext.require(), id);
        if (invoiced) {
            throw new BusinessException("Ce relevé est rattaché à une facture : il ne peut pas être supprimé.", 409);
        }
        readingRepository.delete(reading);
        auditService.log("DELETE", "READING", id, "Suppression du relevé");
    }

    // ------------------------------------------------------------------ Interne

    private Reading requireReading(UUID id) {
        UUID tenantId = TenantContext.require();
        return readingRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Relevé introuvable.", 404));
    }

    private ReadingDtos.ReadingSummary toSummary(Reading reading) {
        Meter meter = reading.getMeter();
        Consumer consumer = reading.getConsumer();
        return new ReadingDtos.ReadingSummary(
                reading.getId(),
                meter != null ? meter.getId() : null,
                meter != null ? meter.getSerialNumber() : null,
                consumer != null ? consumer.getId() : null,
                consumer != null ? consumer.getFullName() : null,
                reading.getPreviousIndex(),
                reading.getCurrentIndex(),
                reading.getConsumption(),
                reading.getPeriodStart(),
                reading.getPeriodEnd(),
                reading.getReadingDate(),
                reading.getNotes(),
                reading.getCreatedAt());
    }
}
