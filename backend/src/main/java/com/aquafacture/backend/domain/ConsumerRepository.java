package com.aquafacture.backend.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConsumerRepository extends JpaRepository<Consumer, UUID>, JpaSpecificationExecutor<Consumer> {

    Optional<Consumer> findByIdAndTenantId(UUID id, UUID tenantId);

    Optional<Consumer> findByTenantIdAndCode(UUID tenantId, String code);

    Optional<Consumer> findByTenantIdAndMeterId(UUID tenantId, java.util.UUID meterId);

    List<Consumer> findByTenantIdOrderByLastNameAscFirstNameAsc(UUID tenantId);

    List<Consumer> findByTenantIdAndStatusOrderByLastNameAscFirstNameAsc(UUID tenantId, ConsumerStatus status);

    long countByTenantId(UUID tenantId);

    long countByTenantIdAndStatus(UUID tenantId, ConsumerStatus status);
}
