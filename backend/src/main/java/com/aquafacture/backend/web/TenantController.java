package com.aquafacture.backend.web;

import com.aquafacture.backend.service.TenantService;
import com.aquafacture.backend.web.dto.TenantDtos;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Administration des organisations : réservé au compte de plateforme.
 */
@RestController
@RequestMapping("/tenants")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class TenantController {

    private final TenantService tenantService;

    public TenantController(TenantService tenantService) {
        this.tenantService = tenantService;
    }

    @GetMapping
    public List<TenantDtos.TenantDetail> list() {
        return tenantService.list();
    }

    @GetMapping("/{id}")
    public TenantDtos.TenantDetail get(@PathVariable UUID id) {
        return tenantService.get(id);
    }

    @PostMapping
    public ResponseEntity<TenantDtos.TenantDetail> create(@RequestBody TenantDtos.TenantRequest request) {
        return ResponseEntity.status(201).body(tenantService.create(request));
    }

    @PutMapping("/{id}")
    public TenantDtos.TenantDetail update(@PathVariable UUID id,
                                           @RequestBody TenantDtos.TenantRequest request) {
        return tenantService.update(id, request);
    }

    @PostMapping("/{id}/deactivate")
    public TenantDtos.TenantDetail deactivate(@PathVariable UUID id) {
        return tenantService.deactivate(id, false);
    }

    @PostMapping("/{id}/activate")
    public TenantDtos.TenantDetail activate(@PathVariable UUID id) {
        return tenantService.deactivate(id, true);
    }
}
