package com.aquafacture.backend.web;

import com.aquafacture.backend.service.AuthService;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.AuthDtos;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Points d'entrée liés à l'authentification et au profil de l'utilisateur connecté.
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final TenantRepository tenantRepository;

    public AuthController(AuthService authService, TenantRepository tenantRepository) {
        this.authService = authService;
        this.tenantRepository = tenantRepository;
    }

    @PostMapping("/login")
    public AuthDtos.LoginResponse login(@RequestBody AuthDtos.LoginRequest request) {
        return authService.login(request);
    }

    /** Inscription libre : crée l'organisation et son administrateur, puis connecte l'utilisateur. */
    @PostMapping("/register")
    public ResponseEntity<AuthDtos.LoginResponse> register(@RequestBody AuthDtos.RegisterRequest request) {
        return ResponseEntity.status(201).body(authService.register(request));
    }

    /** Vérifie un code d'organisation avant la connexion (affiche le nom sur l'écran de connexion). */
    @GetMapping("/tenant-code")
    public ResponseEntity<Map<String, String>> tenantCode(@RequestParam String code) {
        return tenantRepository.findByCodeIgnoreCaseAndActiveTrue(code.trim())
                .map(tenant -> ResponseEntity.ok(Map.of(
                        "code", tenant.getCode(),
                        "name", tenant.getName(),
                        "logoUrl", tenant.getLogoUrl() == null ? "" : tenant.getLogoUrl(),
                        "currency", tenant.getCurrency())))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/me")
    public AuthDtos.UserSummary me() {
        return authService.me();
    }

    @PostMapping("/password")
    public ResponseEntity<Void> changePassword(@RequestBody AuthDtos.ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/preferences")
    public AuthDtos.UserSummary updatePreferences(@RequestBody AuthDtos.PreferencesRequest request) {
        return authService.updatePreferences(request);
    }
}
