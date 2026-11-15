package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.InvoiceRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.security.AppUserRepository;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.TenantDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Administration des organisations (propriétaires de forage) par le compte de plateforme.
 */
@Service
public class TenantService {

    private final TenantRepository tenantRepository;
    private final TenantSettingsRepository settingsRepository;
    private final AppUserRepository userRepository;
    private final ConsumerRepository consumerRepository;
    private final InvoiceRepository invoiceRepository;
    private final AuditService auditService;

    public TenantService(TenantRepository tenantRepository,
                         TenantSettingsRepository settingsRepository,
                         AppUserRepository userRepository,
                         ConsumerRepository consumerRepository,
                         InvoiceRepository invoiceRepository,
                         AuditService auditService) {
        this.tenantRepository = tenantRepository;
        this.settingsRepository = settingsRepository;
        this.userRepository = userRepository;
        this.consumerRepository = consumerRepository;
        this.invoiceRepository = invoiceRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<TenantDtos.TenantDetail> list() {
        return tenantRepository.findAll().stream().map(this::toDetail).toList();
    }

    @Transactional(readOnly = true)
    public TenantDtos.TenantDetail get(UUID id) {
        return toDetail(tenantRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Organisation introuvable.", 404)));
    }

    @Transactional
    public TenantDtos.TenantDetail create(TenantDtos.TenantRequest request) {
        if (request.code() == null || request.code().isBlank()) {
            throw new BusinessException("Le code de l'organisation est obligatoire.");
        }
        String code = request.code().trim().toLowerCase();
        if (tenantRepository.existsByCode(code)) {
            throw new BusinessException("Ce code d'organisation existe déjà.", 409);
        }

        Tenant tenant = new Tenant();
        tenant.setCode(code);
        applyRequest(tenant, request);
        Tenant saved = tenantRepository.save(tenant);

        // Paramètres par défaut de l'organisation.
        TenantSettings settings = new TenantSettings();
        settings.setTenantId(saved.getId());
        if (request.currency() != null && !request.currency().isBlank()) {
            settings.setCurrency(request.currency().trim().toUpperCase());
        }
        if (request.locale() != null && !request.locale().isBlank()) {
            settings.setLanguage(request.locale().trim());
        }
        settingsRepository.save(settings);

        auditService.log("CREATE", "TENANT", saved.getId(), "Création de l'organisation " + saved.getName());
        return toDetail(saved);
    }

    @Transactional
    public TenantDtos.TenantDetail update(UUID id, TenantDtos.TenantRequest request) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Organisation introuvable.", 404));

        if (request.code() != null && !request.code().isBlank()
                && !request.code().trim().equalsIgnoreCase(tenant.getCode())) {
            String code = request.code().trim().toLowerCase();
            if (tenantRepository.existsByCode(code)) {
                throw new BusinessException("Ce code d'organisation existe déjà.", 409);
            }
            tenant.setCode(code);
        }
        applyRequest(tenant, request);
        Tenant saved = tenantRepository.save(tenant);
        auditService.log("UPDATE", "TENANT", saved.getId(), "Modification de l'organisation " + saved.getName());
        return toDetail(saved);
    }

    @Transactional
    public TenantDtos.TenantDetail deactivate(UUID id, boolean active) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Organisation introuvable.", 404));
        tenant.setActive(active);
        Tenant saved = tenantRepository.save(tenant);
        auditService.log(active ? "ACTIVATE" : "DEACTIVATE", "TENANT", saved.getId(),
                (active ? "Réactivation" : "Désactivation") + " de l'organisation " + saved.getName());
        return toDetail(saved);
    }

    private void applyRequest(Tenant tenant, TenantDtos.TenantRequest request) {
        if (request.name() != null && !request.name().isBlank()) {
            tenant.setName(request.name().trim());
        }
        tenant.setLegalName(request.legalName());
        tenant.setAddress(request.address());
        tenant.setPhone(request.phone());
        tenant.setEmail(request.email());
        tenant.setLogoUrl(request.logoUrl());
        if (request.currency() != null && !request.currency().isBlank()) {
            tenant.setCurrency(request.currency().trim().toUpperCase());
        }
        if (request.locale() != null && !request.locale().isBlank()) {
            tenant.setLocale(request.locale().trim());
        }
        tenant.setActive(request.active());
    }

    private TenantDtos.TenantDetail toDetail(Tenant tenant) {
        return new TenantDtos.TenantDetail(
                tenant.getId(),
                tenant.getCode(),
                tenant.getName(),
                tenant.getLegalName(),
                tenant.getAddress(),
                tenant.getPhone(),
                tenant.getEmail(),
                tenant.getLogoUrl(),
                tenant.getCurrency(),
                tenant.getLocale(),
                tenant.isActive(),
                userRepository.countByTenantId(tenant.getId()),
                consumerRepository.countByTenantId(tenant.getId()),
                invoiceRepository.countByTenantId(tenant.getId()));
    }
}
