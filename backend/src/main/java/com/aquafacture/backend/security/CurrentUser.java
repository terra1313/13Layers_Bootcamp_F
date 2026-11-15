package com.aquafacture.backend.security;

import com.aquafacture.backend.tenant.TenantContext;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

/**
 * Accès simplifié à l'utilisateur authentifié (extrait du jeton JWT).
 */
@Component
public class CurrentUser {

    private Optional<JwtAuthenticationToken> authentication() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken jwtAuthentication) {
            return Optional.of(jwtAuthentication);
        }
        return Optional.empty();
    }

    public UUID id() {
        return authentication()
                .map(token -> token.getToken().getClaimAsString("uid"))
                .filter(value -> value != null && !value.isBlank())
                .map(UUID::fromString)
                .orElse(null);
    }

    public String username() {
        return authentication().map(token -> token.getToken().getSubject()).orElse(null);
    }

    public String fullName() {
        return authentication()
                .map(token -> token.getToken().getClaimAsString("name"))
                .orElse(null);
    }

    public Role role() {
        return authentication()
                .map(token -> token.getToken().getClaimAsString("role"))
                .map(Role::valueOf)
                .orElse(Role.VIEWER);
    }

    public UUID tenantId() {
        return authentication()
                .map(token -> token.getToken().getClaimAsString("tid"))
                .filter(value -> value != null && !value.isBlank())
                .map(UUID::fromString)
                .orElse(null);
    }

    public boolean isSuperAdmin() {
        return role() == Role.SUPER_ADMIN;
    }

    /** @return l'organisation courante ; lève une exception si la requête est en portée plateforme. */
    public UUID requireTenantId() {
        return TenantContext.require();
    }
}
