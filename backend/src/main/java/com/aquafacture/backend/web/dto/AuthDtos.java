package com.aquafacture.backend.web.dto;

import com.aquafacture.backend.security.Role;

import java.util.UUID;

/**
 * Objets de transfert de la couche authentification.
 */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(String tenantCode, String username, String password) {
    }

    /**
     * Inscription libre d'un propriétaire de forage : crée l'organisation et son compte
     * administrateur, puis connecte immédiatement l'utilisateur.
     */
    public record RegisterRequest(
            String organizationName,
            String tenantCode,
            String fullName,
            String username,
            String email,
            String phone,
            String password
    ) {
    }

    public record LoginResponse(
            String token,
            String tokenType,
            long expiresIn,
            UserSummary user,
            TenantSummary tenant
    ) {
    }

    public record UserSummary(
            UUID id,
            String username,
            String fullName,
            String email,
            String phone,
            Role role,
            UUID tenantId,
            String tenantCode,
            String tenantName,
            String preferences
    ) {
    }

    public record TenantSummary(
            UUID id,
            String code,
            String name,
            String legalName,
            String address,
            String phone,
            String email,
            String logoUrl,
            String currency,
            String locale,
            String language,
            String accentColor
    ) {
    }

    public record ChangePasswordRequest(String currentPassword, String newPassword) {
    }

    public record PreferencesRequest(String theme, String accentColor, String language, String density) {
    }
}
