package com.aquafacture.backend.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface TenantSettingsRepository extends JpaRepository<TenantSettings, UUID> {

    Optional<TenantSettings> findByTenantId(UUID tenantId);

    /**
     * Verrouille la ligne de paramètres de l'organisation : utilisé pour générer les numéros
     * de facture et de reçu sans doublon lors d'émissions concurrentes.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from TenantSettings s where s.tenantId = :tenantId")
    Optional<TenantSettings> findByTenantIdForUpdate(@Param("tenantId") UUID tenantId);
}
