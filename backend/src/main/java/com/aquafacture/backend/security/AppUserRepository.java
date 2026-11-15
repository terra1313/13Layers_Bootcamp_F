package com.aquafacture.backend.security;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {

    Optional<AppUser> findByUsernameAndTenantId(String username, UUID tenantId);

    Optional<AppUser> findByUsernameAndTenantIdIsNull(String username);

    List<AppUser> findByTenantIdOrderByFullNameAsc(UUID tenantId);

    List<AppUser> findByTenantIdAndActiveTrueOrderByFullNameAsc(UUID tenantId);

    boolean existsByUsernameAndTenantId(String username, UUID tenantId);

    long countByTenantId(UUID tenantId);
}
