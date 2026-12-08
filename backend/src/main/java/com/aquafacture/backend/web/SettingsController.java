package com.aquafacture.backend.web;

import com.aquafacture.backend.service.SettingsService;
import com.aquafacture.backend.web.dto.SettingsDtos;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Paramètres de facturation et de personnalisation de l'organisation courante.
 */
@RestController
@RequestMapping("/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public SettingsDtos.SettingsResponse get() {
        return toResponse(settingsService.getOrCreate());
    }

    @PutMapping
    public SettingsDtos.SettingsResponse update(@RequestBody SettingsDtos.SettingsRequest request) {
        return toResponse(settingsService.update(request));
    }

    static SettingsDtos.SettingsResponse toResponse(com.aquafacture.backend.domain.TenantSettings settings) {
        return new SettingsDtos.SettingsResponse(
                settings.getTenantId(),
                settings.getUnitPrice(),
                settings.getFixedFee(),
                settings.getMeterMaintenanceFee(),
                settings.getMinimumBillableConsumption(),
                settings.getDiscountAmount(),
                settings.getTaxRate(),
                settings.getTaxLabel(),
                settings.getPenaltyRate(),
                settings.getPenaltyPeriods(),
                settings.getPenaltyBase(),
                settings.getPenaltyMaxPeriods(),
                settings.getPaymentDelayDays(),
                settings.getInvoicePrefix(),
                settings.getReceiptPrefix(),
                settings.getLogoUrl(),
                settings.getAccentColor(),
                settings.getInvoiceFooter(),
                settings.getInvoiceNote(),
                settings.getWaterUnitLabel(),
                settings.getLanguage(),
                settings.getCurrency());
    }
}
