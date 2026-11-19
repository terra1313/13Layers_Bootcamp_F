package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.security.AppUser;
import com.aquafacture.backend.security.AppUserRepository;
import com.aquafacture.backend.security.CurrentUser;
import com.aquafacture.backend.security.JwtService;
import com.aquafacture.backend.security.Role;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.AuthDtos;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

/**
 * Authentification des utilisateurs et gestion de leur profil.
 */
@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final TenantSettingsRepository settingsRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUser currentUser;
    private final AuditService auditService;

    public AuthService(AppUserRepository userRepository,
                       TenantRepository tenantRepository,
                       TenantSettingsRepository settingsRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       CurrentUser currentUser,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.settingsRepository = settingsRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUser = currentUser;
        this.auditService = auditService;
    }

    @Transactional
    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        if (request == null || request.username() == null || request.password() == null) {
            throw new BusinessException("Identifiant et mot de passe obligatoires.", 400);
        }

        AppUser user;
        Tenant tenant = null;

        if (request.tenantCode() != null && !request.tenantCode().isBlank()) {
            tenant = tenantRepository.findByCodeIgnoreCaseAndActiveTrue(request.tenantCode().trim())
                    .orElseThrow(() -> invalidCredentials());
            user = userRepository.findByUsernameAndTenantId(request.username().trim(), tenant.getId())
                    .orElseThrow(AuthService::invalidCredentials);
        } else {
            user = userRepository.findByUsernameAndTenantIdIsNull(request.username().trim())
                    .orElseThrow(AuthService::invalidCredentials);
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw invalidCredentials();
        }
        if (!user.isActive()) {
            throw new BusinessException("Ce compte est désactivé. Contactez votre administrateur.", 403);
        }

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        String token = jwtService.issue(user, tenant);
        auditService.log("LOGIN", "USER", user.getId(), "Connexion de " + user.getUsername());

        return new AuthDtos.LoginResponse(
                token,
                "Bearer",
                jwtService.getValiditySeconds(),
                toUserSummary(user, tenant),
                tenant == null ? null : toTenantSummary(tenant));
    }

    /**
     * Inscription d'un nouveau forage : création de l'organisation, des paramètres par défaut
     * et du compte administrateur, puis connexion immédiate.
     */
    @Transactional
    public AuthDtos.LoginResponse register(AuthDtos.RegisterRequest request) {
        if (request == null) {
            throw new BusinessException("Le formulaire d'inscription est incomplet.", 400);
        }

        String organizationName = trimToNull(request.organizationName());
        String fullName = trimToNull(request.fullName());
        String username = trimToNull(request.username());
        String password = request.password();
        String email = trimToNull(request.email());
        String phone = trimToNull(request.phone());

        if (organizationName == null) {
            throw new BusinessException("Le nom de l'organisation est obligatoire.", 400);
        }
        if (organizationName.length() > 150) {
            throw new BusinessException("Le nom de l'organisation ne peut pas dépasser 150 caractères.", 400);
        }
        if (fullName == null) {
            throw new BusinessException("Le nom complet de l'administrateur est obligatoire.", 400);
        }
        if (fullName.length() > 150) {
            throw new BusinessException("Le nom complet ne peut pas dépasser 150 caractères.", 400);
        }
        if (username == null || !username.matches("[A-Za-z0-9._-]{3,80}")) {
            throw new BusinessException(
                    "L'identifiant doit contenir de 3 à 80 caractères (lettres, chiffres, point, tiret ou souligné).",
                    400);
        }
        if (password == null || password.length() < 8) {
            throw new BusinessException("Le mot de passe doit contenir au moins 8 caractères.", 400);
        }
        if (email != null && !email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) {
            throw new BusinessException("L'adresse courriel n'est pas valide.", 400);
        }

        String code = normalizeCode(request.tenantCode() == null || request.tenantCode().isBlank()
                ? organizationName
                : request.tenantCode());
        if (code.length() < 3) {
            throw new BusinessException(
                    "Le code de l'organisation doit contenir au moins 3 caractères.", 400);
        }
        if (tenantRepository.existsByCode(code)) {
            throw new BusinessException("Ce code d'organisation est déjà utilisé. Choisissez-en un autre.", 409);
        }

        Tenant tenant = new Tenant();
        tenant.setCode(code);
        tenant.setName(organizationName);
        tenant.setLegalName(organizationName);
        tenant.setEmail(email);
        tenant.setPhone(phone);
        tenant.setCurrency("XOF");
        tenant.setLocale("fr-FR");
        tenant.setActive(true);
        Tenant savedTenant = tenantRepository.save(tenant);

        TenantSettings settings = new TenantSettings();
        settings.setTenantId(savedTenant.getId());
        settings.setCurrency("XOF");
        settings.setLanguage("fr");
        settingsRepository.save(settings);

        AppUser user = new AppUser();
        user.setTenantId(savedTenant.getId());
        user.setUsername(username);
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setRole(Role.TENANT_ADMIN);
        user.setActive(true);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        String token = jwtService.issue(user, savedTenant);
        return new AuthDtos.LoginResponse(
                token,
                "Bearer",
                jwtService.getValiditySeconds(),
                toUserSummary(user, savedTenant),
                toTenantSummary(savedTenant));
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserSummary me() {
        AppUser user = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new BusinessException("Utilisateur introuvable.", 404));
        Tenant tenant = user.getTenantId() == null ? null
                : tenantRepository.findById(user.getTenantId()).orElse(null);
        return toUserSummary(user, tenant);
    }

    @Transactional
    public void changePassword(AuthDtos.ChangePasswordRequest request) {
        AppUser user = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new BusinessException("Utilisateur introuvable.", 404));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Le mot de passe actuel est incorrect.", 400);
        }
        if (request.newPassword() == null || request.newPassword().length() < 8) {
            throw new BusinessException("Le nouveau mot de passe doit contenir au moins 8 caractères.", 400);
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        auditService.log("PASSWORD_CHANGE", "USER", user.getId(), "Changement de mot de passe");
    }

    /** Enregistre les préférences d'affichage (thème, couleur, langue, densité). */
    @Transactional
    public AuthDtos.UserSummary updatePreferences(AuthDtos.PreferencesRequest request) {
        AppUser user = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new BusinessException("Utilisateur introuvable.", 404));

        String preferences = "{\"theme\":\"%s\",\"accentColor\":\"%s\",\"language\":\"%s\",\"density\":\"%s\"}"
                .formatted(
                        safe(request.theme(), "light"),
                        safe(request.accentColor(), "#0E7C86"),
                        safe(request.language(), "fr"),
                        safe(request.density(), "comfortable"));

        user.setPreferences(preferences);
        userRepository.save(user);
        return toUserSummary(user, user.getTenantId() == null ? null
                : tenantRepository.findById(user.getTenantId()).orElse(null));
    }

    // ------------------------------------------------------------------ Interne

    private static BusinessException invalidCredentials() {
        return new BusinessException("Identifiants invalides ou organisation inconnue.", 401);
    }

    private static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    /** Transforme un libellé libre en code d'organisation (slug) : « Forage Sahel » → forage-sahel. */
    private static String normalizeCode(String value) {
        String slug = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (slug.length() > 50) {
            slug = slug.substring(0, 50).replaceAll("-+$", "");
        }
        return slug;
    }

    private static String safe(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    public static AuthDtos.UserSummary toUserSummary(AppUser user, Tenant tenant) {
        return new AuthDtos.UserSummary(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getTenantId(),
                tenant != null ? tenant.getCode() : null,
                tenant != null ? tenant.getName() : null,
                user.getPreferences());
    }

    public static AuthDtos.TenantSummary toTenantSummary(Tenant tenant) {
        return new AuthDtos.TenantSummary(
                tenant.getId(),
                tenant.getCode(),
                tenant.getName(),
                tenant.getLegalName(),
                tenant.getAddress(),
                tenant.getPhone(),
                tenant.getEmail(),
                tenant.getLogoUrl(),
                tenant.getCurrency(),
                tenant.getLocale(),
                tenant.getLocale(),
                "#0E7C86");
    }

    /** Rôle administrateur de l'organisation courante. */
    public static boolean isTenantAdmin(Role role) {
        return role == Role.TENANT_ADMIN || role == Role.SUPER_ADMIN;
    }

    /** Identifiant de l'organisation courante (null pour un compte de plateforme). */
    public UUID currentTenantId() {
        return currentUser.tenantId();
    }
}
