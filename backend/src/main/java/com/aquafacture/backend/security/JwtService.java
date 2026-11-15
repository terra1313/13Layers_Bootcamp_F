package com.aquafacture.backend.security;

import com.aquafacture.backend.tenant.Tenant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Émet les jetons JWT de l'application.
 *
 * <p>Revendications : {@code sub} (identifiant), {@code uid} (identifiant technique),
 * {@code name} (nom affiché), {@code role} (profil) et {@code tid} (organisation). L'absence
 * de {@code tid} identifie un compte de plateforme, autorisé à administrer toutes les
 * organisations.</p>
 */
@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final String issuer;
    private final long validityMinutes;

    public JwtService(JwtEncoder jwtEncoder,
                      @Value("${app.security.jwt.issuer}") String issuer,
                      @Value("${app.security.jwt.access-token-validity-minutes}") long validityMinutes) {
        this.jwtEncoder = jwtEncoder;
        this.issuer = issuer;
        this.validityMinutes = validityMinutes;
    }

    public String issue(AppUser user, Tenant tenant) {
        Instant now = Instant.now();

        JwtClaimsSet.Builder builder = JwtClaimsSet.builder()
                .issuer(issuer)
                .issuedAt(now)
                .expiresAt(now.plus(validityMinutes, ChronoUnit.MINUTES))
                .subject(user.getUsername())
                .claim("uid", user.getId().toString())
                .claim("name", user.getFullName())
                .claim("role", user.getRole().name());

        if (user.getTenantId() != null) {
            builder.claim("tid", user.getTenantId().toString());
            if (tenant != null) {
                builder.claim("tcode", tenant.getCode());
            }
        }

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, builder.build())).getTokenValue();
    }

    public long getValiditySeconds() {
        return validityMinutes * 60;
    }
}
