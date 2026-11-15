package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.ConsumerStatus;
import com.aquafacture.backend.domain.Invoice;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.InvoiceStatus;
import com.aquafacture.backend.domain.Meter;
import com.aquafacture.backend.domain.MeterRepository;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.ConsumerDtos;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Gestion des consommateurs : ajout, modification, blocage, suppression et recherche.
 */
@Service
public class ConsumerService {

    private final ConsumerRepository consumerRepository;
    private final InvoiceRepository invoiceRepository;
    private final MeterRepository meterRepository;
    private final ReadingRepository readingRepository;
    private final TenantSettingsRepository settingsRepository;
    private final AuditService auditService;

    public ConsumerService(ConsumerRepository consumerRepository,
                           InvoiceRepository invoiceRepository,
                           MeterRepository meterRepository,
                           ReadingRepository readingRepository,
                           TenantSettingsRepository settingsRepository,
                           AuditService auditService) {
        this.consumerRepository = consumerRepository;
        this.invoiceRepository = invoiceRepository;
        this.meterRepository = meterRepository;
        this.readingRepository = readingRepository;
        this.settingsRepository = settingsRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public Page<ConsumerDtos.ConsumerSummary> list(String search, ConsumerStatus status, Pageable pageable) {
        UUID tenantId = TenantContext.require();

        String pattern = search == null || search.isBlank()
                ? null : "%" + search.trim().toLowerCase() + "%";

        Specification<Consumer> filter = (root, query, cb) -> {
            java.util.List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (pattern != null) {
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("code")), pattern),
                        cb.like(cb.lower(root.get("firstName")), pattern),
                        cb.like(cb.lower(root.get("lastName")), pattern),
                        cb.like(cb.lower(cb.concat(cb.concat(root.get("firstName"), " "), root.get("lastName"))), pattern),
                        cb.like(cb.lower(root.get("phone")), pattern),
                        cb.like(cb.lower(root.get("district")), pattern)));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };

        return consumerRepository.findAll(filter, pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public ConsumerDtos.ConsumerDetail get(UUID id) {
        Consumer consumer = requireConsumer(id);
        return new ConsumerDtos.ConsumerDetail(toSummary(consumer), consumer.getNotes(), consumer.getTenantId());
    }

    @Transactional
    public ConsumerDtos.ConsumerDetail create(ConsumerDtos.ConsumerRequest request) {
        UUID tenantId = TenantContext.require();

        Consumer consumer = new Consumer();
        applyRequest(consumer, request, tenantId);

        if (request.code() != null && !request.code().isBlank()) {
            consumer.setCode(request.code().trim());
        }

        if (consumer.getCode() == null || consumer.getCode().isBlank()) {
            consumer.setCode(nextConsumerCode(tenantId));
        } else if (consumerRepository.findByTenantIdAndCode(tenantId, consumer.getCode()).isPresent()) {
            throw new BusinessException("Ce code consommateur existe déjà.", 409);
        }

        Consumer saved = consumerRepository.save(consumer);
        auditService.log("CREATE", "CONSUMER", saved.getId(), "Ajout du consommateur " + saved.getFullName());
        return new ConsumerDtos.ConsumerDetail(toSummary(saved), saved.getNotes(), saved.getTenantId());
    }

    @Transactional
    public ConsumerDtos.ConsumerDetail update(UUID id, ConsumerDtos.ConsumerRequest request) {
        UUID tenantId = TenantContext.require();
        Consumer consumer = requireConsumer(id);

        if (request.code() != null && !request.code().isBlank()
                && !request.code().equalsIgnoreCase(consumer.getCode())) {
            if (consumerRepository.findByTenantIdAndCode(tenantId, request.code()).isPresent()) {
                throw new BusinessException("Ce code consommateur existe déjà.", 409);
            }
            consumer.setCode(request.code().trim());
        }

        applyRequest(consumer, request, tenantId);

        Consumer saved = consumerRepository.save(consumer);
        auditService.log("UPDATE", "CONSUMER", saved.getId(), "Modification du consommateur " + saved.getFullName());
        return new ConsumerDtos.ConsumerDetail(toSummary(saved), saved.getNotes(), saved.getTenantId());
    }

    /** Bloque ou réactive un consommateur. */
    @Transactional
    public ConsumerDtos.ConsumerDetail setStatus(UUID id, ConsumerStatus status) {
        Consumer consumer = requireConsumer(id);
        consumer.setStatus(status);
        Consumer saved = consumerRepository.save(consumer);
        auditService.log(status == ConsumerStatus.BLOCKED ? "BLOCK" : "UNBLOCK", "CONSUMER", saved.getId(),
                "Statut du consommateur " + saved.getFullName() + " : " + status);
        return new ConsumerDtos.ConsumerDetail(toSummary(saved), saved.getNotes(), saved.getTenantId());
    }

    @Transactional
    public void delete(UUID id) {
        Consumer consumer = requireConsumer(id);
        long invoiceCount = invoiceRepository.countByTenantIdAndConsumerId(TenantContext.require(), id);
        if (invoiceCount > 0) {
            throw new BusinessException(
                    "Ce consommateur possède des factures : supprimez-les ou annulez-les avant de le supprimer.", 409);
        }
        consumerRepository.delete(consumer);
        auditService.log("DELETE", "CONSUMER", id, "Suppression du consommateur " + consumer.getFullName());
    }

    // ------------------------------------------------------------------ Interne

    private Consumer requireConsumer(UUID id) {
        UUID tenantId = TenantContext.require();
        return consumerRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException("Consommateur introuvable.", 404));
    }

    private void applyRequest(Consumer consumer, ConsumerDtos.ConsumerRequest request, UUID tenantId) {
        if (request.firstName() == null || request.firstName().isBlank()) {
            throw new BusinessException("Le prénom du consommateur est obligatoire.");
        }
        if (request.lastName() == null || request.lastName().isBlank()) {
            throw new BusinessException("Le nom du consommateur est obligatoire.");
        }
        consumer.setFirstName(request.firstName().trim());
        consumer.setLastName(request.lastName().trim());
        consumer.setPhone(request.phone());
        consumer.setEmail(request.email());
        consumer.setAddress(request.address());
        consumer.setDistrict(request.district());
        consumer.setConnectionDate(request.connectionDate());
        consumer.setNotes(request.notes());

        if (request.status() != null) {
            consumer.setStatus(request.status());
        }

        if (request.meterId() != null) {
            Meter meter = meterRepository.findByIdAndTenantId(request.meterId(), tenantId)
                    .orElseThrow(() -> new BusinessException("Compteur introuvable.", 404));
            consumerRepository.findByTenantIdAndMeterId(tenantId, meter.getId())
                    .filter(other -> !other.getId().equals(consumer.getId()))
                    .ifPresent(other -> {
                        throw new BusinessException(
                                "Ce compteur est déjà attribué à " + other.getFullName() + ".", 409);
                    });
            consumer.setMeter(meter);
        } else {
            consumer.setMeter(null);
        }
    }

    private String nextConsumerCode(UUID tenantId) {
        TenantSettings settings = settingsRepository.findByTenantIdForUpdate(tenantId).orElse(null);
        long sequence = settings == null ? consumerRepository.countByTenantId(tenantId) + 1
                : settings.getNextConsumerSequence();
        if (settings != null) {
            settings.setNextConsumerSequence(sequence + 1);
            settingsRepository.save(settings);
        }
        return "C-%04d".formatted(sequence);
    }

    private ConsumerDtos.ConsumerSummary toSummary(Consumer consumer) {
        UUID tenantId = consumer.getTenantId();
        Meter meter = consumer.getMeter();

        Reading lastReading = null;
        if (meter != null) {
            lastReading = readingRepository
                    .findFirstByTenantIdAndMeterIdOrderByReadingDateDesc(tenantId, meter.getId())
                    .orElse(null);
        }

        List<Invoice> invoices = invoiceRepository.findByTenantIdAndConsumerId(tenantId, consumer.getId());
        BigDecimal outstanding = invoices.stream()
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.PENDING_PAYMENT
                        || invoice.getStatus() == InvoiceStatus.OVERDUE)
                .map(invoice -> invoice.getTotalAmount().subtract(invoice.getAmountPaid()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ConsumerDtos.ConsumerSummary(
                consumer.getId(),
                consumer.getCode(),
                consumer.getFirstName(),
                consumer.getLastName(),
                consumer.getFullName(),
                consumer.getPhone(),
                consumer.getEmail(),
                consumer.getAddress(),
                consumer.getDistrict(),
                consumer.getConnectionDate(),
                consumer.getStatus(),
                meter != null ? meter.getId() : null,
                meter != null ? meter.getSerialNumber() : null,
                lastReading != null ? lastReading.getCurrentIndex() : null,
                lastReading != null ? lastReading.getConsumption() : null,
                outstanding,
                invoices.size(),
                consumer.getCreatedAt());
    }
}
