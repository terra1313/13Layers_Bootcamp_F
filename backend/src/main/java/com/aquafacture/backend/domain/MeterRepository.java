package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MeterRepository extends JpaRepository<Meter, UUID> {

    Optional<Meter> findByIdAndTenantId(UUID id, UUID tenantId);

    Optional<Meter> findByTenantIdAndSerialNumber(UUID tenantId, String serialNumber);

    List<Meter> findByTenantIdOrderBySerialNumberAsc(UUID tenantId);

    long countByTenantId(UUID tenantId);
}
