package com.aquafacture.backend.web;

import com.aquafacture.backend.service.UserService;
import com.aquafacture.backend.web.dto.SettingsDtos;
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
 * Gestion des utilisateurs de l'organisation courante.
 */
@RestController
@RequestMapping("/users")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'TENANT_ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<SettingsDtos.UserSummary> list() {
        return userService.list();
    }

    @GetMapping("/{id}")
    public SettingsDtos.UserSummary get(@PathVariable UUID id) {
        return userService.get(id);
    }

    @PostMapping
    public ResponseEntity<SettingsDtos.UserSummary> create(@RequestBody SettingsDtos.UserRequest request) {
        return ResponseEntity.status(201).body(userService.create(request));
    }

    @PutMapping("/{id}")
    public SettingsDtos.UserSummary update(@PathVariable UUID id,
                                           @RequestBody SettingsDtos.UserRequest request) {
        return userService.update(id, request);
    }

    @PostMapping("/{id}/reset-password")
    public SettingsDtos.UserSummary resetPassword(@PathVariable UUID id,
                                                   @RequestBody SettingsDtos.PasswordResetRequest request) {
        return userService.resetPassword(id, request.newPassword());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
