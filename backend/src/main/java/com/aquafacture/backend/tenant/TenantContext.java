package com.aquafacture.backend.tenant;

import com.aquafacture.backend.common.exception.BusinessException;

/**
 * Contexte du tenant courante pour la requête en cours.
 *
 * <p>Le modèle multi-tenant retenu est « base partagée + colonne {@code tenant_id} ». Chaque
 * entité métier porte son {@code tenant_id} et les services filtrent systématiquement sur la
 * valeur présente dans ce contexte.</p>
 *
 * <p>Une valeur {@code null} signifie « portée plateforme » : elle est réservée à l'administrateur
 * racine (SUPER_ADMIN) qui peut administer l'ensemble des propriétaires de forage. Tout service
 * appelant {@link #require()} sur un contexte plateforme lève une exception, ce qui évite qu'un
 * accès inter-tenant soit possible par inadvertance.</p>
 */
public final class TenantContext {

    /** Identifiant interne de la portée « toutes les plateformes ». */
    public static final String ALL_TENANTS = "ALL";

    private static final ThreadLocal<java.util.UUID> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void set(java.util.UUID tenantId) {
        CURRENT.set(tenantId);
    }

    /** @return l'identifiant du tenant courant, ou {@code null} en portée plateforme. */
    public static java.util.UUID get() {
        return CURRENT.get();
    }

    /** @return l'identifiant du tenant courant, ou une exception si la portée est « plateforme ». */
    public static java.util.UUID require() {
        java.util.UUID tenantId = CURRENT.get();
        if (tenantId == null) {
            throw new BusinessException(
                    "Aucune organisation sélectionnée : l'opération requiert un contexte de tenant.");
        }
        return tenantId;
    }

    /** @return {@code true} si la requête s'exécute en portée plateforme (tous les tenants). */
    public static boolean isPlatformScope() {
        return CURRENT.get() == null;
    }

    public static void clear() {
        CURRENT.remove();
    }
}
