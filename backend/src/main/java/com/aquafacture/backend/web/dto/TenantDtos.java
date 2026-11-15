package com.aquafacture.backend.web.dto;

import java.util.UUID;

/**
 * Objets de transfert du module « Organisations » (plateforme).
 */
public final class TenantDtos {

    private TenantDtos() {
    }

    public record TenantRequest(
            String code,
            String name,
            String legalName,
            String address,
            String phone,
            String email,
            String logoUrl,
            String currency,
            String locale,
            boolean active
    ) {
    }

    public record TenantDetail(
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
            boolean active,
            long userCount,
            long consumerCount,
            long invoiceCount
    ) {
    }
}
