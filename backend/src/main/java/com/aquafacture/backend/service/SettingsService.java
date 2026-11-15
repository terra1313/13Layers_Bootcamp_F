package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.SettingsDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Gestion des paramètres de facturation et de personnalisation d'une organisation.
 */
@Service
public class SettingsService {

    private final TenantSettingsRepository settingsRepository;

    public SettingsService(TenantSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    /** @return les paramètres de l'organisation courante, créés avec les valeurs par défaut si besoin. */
    @Transactional
    public TenantSettings getOrCreate() {
        UUID tenantId = TenantContext.require();
        return settingsRepository.findByTenantId(tenantId).orElseGet(() -> {
            TenantSettings settings = new TenantSettings();
            settings.setTenantId(tenantId);
            return settingsRepository.save(settings);
        });
    }

    @Transactional(readOnly = true)
    public TenantSettings get() {
        UUID tenantId = TenantContext.require();
        return settingsRepository.findByTenantId(tenantId)
                .orElseThrow(() -> new BusinessException("Paramètres non initialisés pour cette organisation.", 404));
    }

    @Transactional
    public TenantSettings update(SettingsDtos.SettingsRequest request) {
        TenantSettings settings = getOrCreate();

        if (request.unitPrice() != null) {
            if (request.unitPrice().signum() < 0) {
                throw new BusinessException("Le prix du m³ ne peut pas être négatif.");
            }
            settings.setUnitPrice(request.unitPrice());
        }
        if (request.fixedFee() != null) {
            settings.setFixedFee(nonNegative(request.fixedFee(), "Redevance fixe"));
        }
        if (request.meterMaintenanceFee() != null) {
            settings.setMeterMaintenanceFee(nonNegative(request.meterMaintenanceFee(), "Frais d'entretien du compteur"));
        }
        if (request.minimumBillableConsumption() != null) {
            settings.setMinimumBillableConsumption(nonNegative(request.minimumBillableConsumption(),
                    "Consommation minimum facturable"));
        }
        if (request.discountAmount() != null) {
            settings.setDiscountAmount(nonNegative(request.discountAmount(), "Remise"));
        }
        if (request.taxRate() != null) {
            if (request.taxRate().signum() < 0 || request.taxRate().compareTo(new BigDecimal("100")) > 0) {
                throw new BusinessException("Le taux de taxe doit être compris entre 0 et 100 %.");
            }
            settings.setTaxRate(request.taxRate());
        }
        if (request.taxLabel() != null) {
            settings.setTaxLabel(request.taxLabel().isBlank() ? null : request.taxLabel().trim());
        }
        if (request.penaltyRate() != null) {
            if (request.penaltyRate().signum() < 0) {
                throw new BusinessException("Le taux de pénalité ne peut pas être négatif.");
            }
            settings.setPenaltyRate(request.penaltyRate());
        }
        if (request.penaltyPeriodDays() != null) {
            if (request.penaltyPeriodDays() < 1) {
                throw new BusinessException("La période de pénalité doit être d'au moins un jour.");
            }
            settings.setPenaltyPeriodDays(request.penaltyPeriodDays());
        }
        if (request.penaltyBase() != null) {
            settings.setPenaltyBase(request.penaltyBase());
        }
        if (request.penaltyMaxPeriods() != null) {
            if (request.penaltyMaxPeriods() < 0) {
                throw new BusinessException("Le nombre maximal de périodes de pénalité ne peut pas être négatif.");
            }
            settings.setPenaltyMaxPeriods(request.penaltyMaxPeriods());
        }
        if (request.paymentDelayDays() != null) {
            if (request.paymentDelayDays() < 0) {
                throw new BusinessException("Le délai de paiement ne peut pas être négatif.");
            }
            settings.setPaymentDelayDays(request.paymentDelayDays());
        }
        if (request.invoicePrefix() != null && !request.invoicePrefix().isBlank()) {
            settings.setInvoicePrefix(request.invoicePrefix().trim().toUpperCase());
        }
        if (request.receiptPrefix() != null && !request.receiptPrefix().isBlank()) {
            settings.setReceiptPrefix(request.receiptPrefix().trim().toUpperCase());
        }
        if (request.logoUrl() != null) {
            settings.setLogoUrl(request.logoUrl().isBlank() ? null : request.logoUrl().trim());
        }
        if (request.accentColor() != null && !request.accentColor().isBlank()) {
            settings.setAccentColor(request.accentColor().trim());
        }
        if (request.invoiceFooter() != null) {
            settings.setInvoiceFooter(request.invoiceFooter());
        }
        if (request.invoiceNote() != null) {
            settings.setInvoiceNote(request.invoiceNote());
        }
        if (request.waterUnitLabel() != null && !request.waterUnitLabel().isBlank()) {
            settings.setWaterUnitLabel(request.waterUnitLabel().trim());
        }
        if (request.language() != null && !request.language().isBlank()) {
            settings.setLanguage(request.language().trim());
        }

        return settingsRepository.save(settings);
    }

    private static BigDecimal nonNegative(BigDecimal value, String label) {
        if (value.signum() < 0) {
            throw new BusinessException(label + " ne peut pas être négatif.");
        }
        return value;
    }
}
