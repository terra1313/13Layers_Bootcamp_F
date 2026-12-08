package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.security.Role;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Objets de transfert du module « Paramètres » et « Utilisateurs ».
 */
public final class SettingsDtos {

    private SettingsDtos() {
    }

    public record SettingsResponse(
            UUID tenantId,
            BigDecimal unitPrice,
            BigDecimal fixedFee,
            BigDecimal meterMaintenanceFee,
            BigDecimal minimumBillableConsumption,
            BigDecimal discountAmount,
            BigDecimal taxRate,
            String taxLabel,
            BigDecimal penaltyMonthlyAmount,
            int paymentDelayDays,
            String invoicePrefix,
            String receiptPrefix,
            String logoUrl,
            String accentColor,
            String invoiceFooter,
            String invoiceNote,
            String waterUnitLabel,
            String language,
            String currency
    ) {
    }

    public record SettingsRequest(
            BigDecimal unitPrice,
            BigDecimal fixedFee,
            BigDecimal meterMaintenanceFee,
            BigDecimal minimumBillableConsumption,
            BigDecimal discountAmount,
            BigDecimal taxRate,
            String taxLabel,
            BigDecimal penaltyMonthlyAmount,
            Integer paymentDelayDays,
            String invoicePrefix,
            String receiptPrefix,
            String logoUrl,
            String accentColor,
            String invoiceFooter,
            String invoiceNote,
            String waterUnitLabel,
            String language
    ) {
    }

    public record UserSummary(
            UUID id,
            String username,
            String fullName,
            String email,
            String phone,
            Role role,
            boolean active,
            UUID tenantId,
            String tenantCode,
            java.time.Instant lastLoginAt,
            String preferences
    ) {
    }

    public record UserRequest(
            String username,
            String fullName,
            String email,
            String phone,
            String password,
            Role role,
            boolean active
    ) {
    }

    public record PasswordResetRequest(String newPassword) {
    }
}
