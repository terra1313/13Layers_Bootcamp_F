package com.aquafacture.backend.security;

import com.aquafacture.backend.tenant.TenantContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Propage l'organisation courante ({@link TenantContext}) à partir du jeton JWT authentifié.
 *
 * <p>Placé juste après le filtre d'authentification par jeton, il garantit que le contexte
 * tenant est disponible dans tous les services métier et qu'il est nettoyé à la fin de la
 * requête (indispensable avec un pool de threads).</p>
 */
@Component
public class TenantContextFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain) throws ServletException, IOException {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication instanceof JwtAuthenticationToken jwtAuthentication) {
                String tenantId = jwtAuthentication.getToken().getClaimAsString("tid");
                if (tenantId != null && !tenantId.isBlank()) {
                    TenantContext.set(UUID.fromString(tenantId));
                } else {
                    // Compte de plateforme : portée sur l'ensemble des organisations.
                    TenantContext.set(null);
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
