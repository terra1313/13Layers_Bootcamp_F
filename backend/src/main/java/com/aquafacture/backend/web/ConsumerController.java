package com.aquafacture.backend.web;

import com.aquafacture.backend.common.web.PageResponse;
import com.aquafacture.backend.domain.ConsumerStatus;
import com.aquafacture.backend.service.ConsumerService;
import com.aquafacture.backend.web.dto.ConsumerDtos;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Module « Consommateurs ».
 */
@RestController
@RequestMapping("/consumers")
public class ConsumerController {

    private final ConsumerService consumerService;

    public ConsumerController(ConsumerService consumerService) {
        this.consumerService = consumerService;
    }

    @GetMapping
    public PageResponse<ConsumerDtos.ConsumerSummary> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ConsumerStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return PageResponse.from(consumerService.list(search, status,
                PageRequest.of(page, Math.min(size, 200), Sort.by("lastName", "firstName"))),
                summary -> summary);
    }

    @GetMapping("/{id}")
    public ConsumerDtos.ConsumerDetail get(@PathVariable UUID id) {
        return consumerService.get(id);
    }

    @PostMapping
    public ResponseEntity<ConsumerDtos.ConsumerDetail> create(@RequestBody ConsumerDtos.ConsumerRequest request) {
        return ResponseEntity.status(201).body(consumerService.create(request));
    }

    @PutMapping("/{id}")
    public ConsumerDtos.ConsumerDetail update(@PathVariable UUID id,
                                              @RequestBody ConsumerDtos.ConsumerRequest request) {
        return consumerService.update(id, request);
    }

    @PostMapping("/{id}/block")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN', 'ACCOUNTANT')")
    public ConsumerDtos.ConsumerDetail block(@PathVariable UUID id) {
        return consumerService.setStatus(id, ConsumerStatus.BLOCKED);
    }

    @PostMapping("/{id}/unblock")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN', 'ACCOUNTANT')")
    public ConsumerDtos.ConsumerDetail unblock(@PathVariable UUID id) {
        return consumerService.setStatus(id, ConsumerStatus.ACTIVE);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        consumerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
