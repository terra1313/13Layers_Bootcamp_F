package com.aquafacture.backend.common.domain;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.tenant.TenantContext;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

import java.util.UUID;

/**
 * Classe de base des entités métier multi-tenant.
 *
 * <p>Le {@code tenant_id} est renseigné automatiquement à la création à partir du
 * {@link TenantContext} et ne peut plus être modifié. Toute tentative de modifier une ligne
 * appartenant à une autre organisation depuis la requête courante est rejetée.</p>
 */
@MappedSuperclass
public abstract class TenantEntity extends BaseEntity {

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private UUID tenantId;

    @PrePersist
    void onTenantPrePersist() {
        if (tenantId == null) {
            tenantId = TenantContext.require();
        }
        onPrePersist();
    }

    @PreUpdate
    void onTenantPreUpdate() {
        UUID current = TenantContext.get();
        if (current != null && !current.equals(tenantId)) {
            throw new BusinessException("Opération inter-organisation non autorisée.", 403);
        }
        onPreUpdate();
    }

    /** @return {@code true} si la ligne appartient bien au tenant de la requête courante. */
    public boolean belongsToCurrentTenant() {
        UUID current = TenantContext.get();
        return current != null && current.equals(tenantId);
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public void setTenantId(UUID tenantId) {
        this.tenantId = tenantId;
    }
}
