package com.aquafacture.backend.web;

import com.aquafacture.backend.service.ReadingService;
import com.aquafacture.backend.web.dto.ReadingDtos;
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

import java.util.List;
import java.util.UUID;

/**
 * Module « Relevés d'index ».
 */
@RestController
@RequestMapping("/readings")
public class ReadingController {

    private final ReadingService readingService;

    public ReadingController(ReadingService readingService) {
        this.readingService = readingService;
    }

    @GetMapping
    public List<ReadingDtos.ReadingSummary> list(@RequestParam(required = false) UUID meterId,
                                                  @RequestParam(required = false) UUID consumerId) {
        return readingService.list(meterId, consumerId);
    }

    @GetMapping("/{id}")
    public ReadingDtos.ReadingSummary get(@PathVariable UUID id) {
        return readingService.get(id);
    }

    @PostMapping
    public ResponseEntity<ReadingDtos.ReadingSummary> create(@RequestBody ReadingDtos.ReadingRequest request) {
        return ResponseEntity.status(201).body(readingService.create(request));
    }

    @PutMapping("/{id}")
    public ReadingDtos.ReadingSummary update(@PathVariable UUID id,
                                             @RequestBody ReadingDtos.ReadingRequest request) {
        return readingService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        readingService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
