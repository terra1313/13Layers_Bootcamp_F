package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReadingRepository extends JpaRepository<Reading, UUID> {

    Optional<Reading> findByIdAndTenantId(UUID id, UUID tenantId);

    List<Reading> findByTenantIdAndMeterIdOrderByReadingDateDesc(UUID tenantId, UUID meterId);

    List<Reading> findByTenantIdOrderByReadingDateDesc(UUID tenantId);

    Optional<Reading> findFirstByTenantIdAndMeterIdOrderByReadingDateDesc(UUID tenantId, UUID meterId);

    long countByTenantId(UUID tenantId);
}
