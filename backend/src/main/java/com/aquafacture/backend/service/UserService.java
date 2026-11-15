package com.aquafacture.backend.service;

import com.aquafacture.backend.common.exception.BusinessException;
import com.aquafacture.backend.security.AppUser;
import com.aquafacture.backend.security.AppUserRepository;
import com.aquafacture.backend.security.Role;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.web.dto.SettingsDtos;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Gestion des utilisateurs d'une organisation.
 */
@Service
public class UserService {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(AppUserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<SettingsDtos.UserSummary> list() {
        UUID tenantId = TenantContext.require();
        return userRepository.findByTenantIdOrderByFullNameAsc(tenantId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public SettingsDtos.UserSummary get(UUID id) {
        return toSummary(requireUser(id));
    }

    @Transactional
    public SettingsDtos.UserSummary create(SettingsDtos.UserRequest request) {
        UUID tenantId = TenantContext.require();

        if (request.username() == null || request.username().isBlank()) {
            throw new BusinessException("L'identifiant de connexion est obligatoire.");
        }
        if (request.fullName() == null || request.fullName().isBlank()) {
            throw new BusinessException("Le nom complet est obligatoire.");
        }
        if (request.password() == null || request.password().length() < 8) {
            throw new BusinessException("Le mot de passe doit contenir au moins 8 caractères.");
        }
        if (userRepository.existsByUsernameAndTenantId(request.username().trim(), tenantId)) {
            throw new BusinessException("Cet identifiant de connexion est déjà utilisé.", 409);
        }

        AppUser user = new AppUser();
        user.setTenantId(tenantId);
        user.setUsername(request.username().trim());
        user.setFullName(request.fullName().trim());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        user.setRole(request.role() != null ? request.role() : Role.VIEWER);
        user.setActive(request.active());
        user.setPasswordHash(passwordEncoder.encode(request.password()));

        AppUser saved = userRepository.save(user);
        auditService.log("CREATE", "USER", saved.getId(), "Création de l'utilisateur " + saved.getUsername());
        return toSummary(saved);
    }

    @Transactional
    public SettingsDtos.UserSummary update(UUID id, SettingsDtos.UserRequest request) {
        AppUser user = requireUser(id);

        if (request.username() != null && !request.username().isBlank()
                && !request.username().equalsIgnoreCase(user.getUsername())) {
            if (userRepository.existsByUsernameAndTenantId(request.username().trim(), user.getTenantId())) {
                throw new BusinessException("Cet identifiant de connexion est déjà utilisé.", 409);
            }
            user.setUsername(request.username().trim());
        }
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        user.setEmail(request.email());
        user.setPhone(request.phone());
        if (request.role() != null) {
            user.setRole(request.role());
        }
        user.setActive(request.active());

        AppUser saved = userRepository.save(user);
        auditService.log("UPDATE", "USER", saved.getId(), "Modification de l'utilisateur " + saved.getUsername());
        return toSummary(saved);
    }

    @Transactional
    public SettingsDtos.UserSummary resetPassword(UUID id, String newPassword) {
        AppUser user = requireUser(id);
        if (newPassword == null || newPassword.length() < 8) {
            throw new BusinessException("Le mot de passe doit contenir au moins 8 caractères.");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        AppUser saved = userRepository.save(user);
        auditService.log("PASSWORD_RESET", "USER", saved.getId(),
                "Réinitialisation du mot de passe de " + saved.getUsername());
        return toSummary(saved);
    }

    @Transactional
    public void delete(UUID id) {
        AppUser user = requireUser(id);
        userRepository.delete(user);
        auditService.log("DELETE", "USER", id, "Suppression de l'utilisateur " + user.getUsername());
    }

    private AppUser requireUser(UUID id) {
        UUID tenantId = TenantContext.require();
        return userRepository.findById(id)
                .filter(user -> user.getTenantId() == null || user.getTenantId().equals(tenantId))
                .orElseThrow(() -> new BusinessException("Utilisateur introuvable.", 404));
    }

    private SettingsDtos.UserSummary toSummary(AppUser user) {
        return new SettingsDtos.UserSummary(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.isActive(),
                user.getTenantId(),
                null,
                user.getLastLoginAt(),
                user.getPreferences());
    }
}
