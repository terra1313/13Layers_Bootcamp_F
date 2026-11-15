package com.aquafacture.backend.web;

import com.aquafacture.backend.service.MeterService;
import com.aquafacture.backend.web.dto.MeterDtos;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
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
 * Module « Compteurs ».
 */
@RestController
@RequestMapping("/meters")
public class MeterController {

    private final MeterService meterService;

    public MeterController(MeterService meterService) {
        this.meterService = meterService;
    }

    @GetMapping
    public List<MeterDtos.MeterSummary> list() {
        return meterService.list();
    }

    @GetMapping("/{id}")
    public MeterDtos.MeterSummary get(@PathVariable UUID id) {
        return meterService.get(id);
    }

    @PostMapping
    public ResponseEntity<MeterDtos.MeterSummary> create(@RequestBody MeterDtos.MeterRequest request) {
        return ResponseEntity.status(201).body(meterService.create(request));
    }

    @PutMapping("/{id}")
    public MeterDtos.MeterSummary update(@PathVariable UUID id, @RequestBody MeterDtos.MeterRequest request) {
        return meterService.update(id, request);
    }

    @PostMapping("/{id}/maintenance")
    public MeterDtos.MeterSummary maintenance(@PathVariable UUID id,
                                              @RequestBody MeterDtos.MaintenanceRequest request) {
        return meterService.registerMaintenance(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        meterService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
