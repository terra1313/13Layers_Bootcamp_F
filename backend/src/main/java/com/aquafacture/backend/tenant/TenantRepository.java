package com.aquafacture.backend.tenant;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TenantRepository extends JpaRepository<Tenant, UUID> {

    Optional<Tenant> findByCode(String code);

    Optional<Tenant> findByCodeAndActiveTrue(String code);

    Optional<Tenant> findByCodeIgnoreCaseAndActiveTrue(String code);

    List<Tenant> findByActiveTrueOrderByNameAsc();

    boolean existsByCode(String code);
}
