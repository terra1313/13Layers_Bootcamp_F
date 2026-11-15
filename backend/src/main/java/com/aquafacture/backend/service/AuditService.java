package com.aquafacture.backend.service;

import com.aquafacture.backend.domain.AuditLog;
import com.aquafacture.backend.domain.AuditLogRepository;
import com.aquafacture.backend.security.CurrentUser;
import com.aquafacture.backend.tenant.TenantContext;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Journalise les actions sensibles dans la table {@code audit_logs}.
 *
 * <p>L'écriture se fait dans une transaction indépendante afin qu'un échec métier ne fasse
 * pas perdre la trace de la tentative.</p>
 */
@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final CurrentUser currentUser;

    public AuditService(AuditLogRepository auditLogRepository, CurrentUser currentUser) {
        this.auditLogRepository = auditLogRepository;
        this.currentUser = currentUser;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String action, String entityType, UUID entityId, String details) {
        AuditLog auditLog = new AuditLog();
        auditLog.setTenantId(TenantContext.get());
        auditLog.setUserId(currentUser.id());
        auditLog.setUsername(currentUser.username());
        auditLog.setAction(action);
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setDetails(details);
        auditLogRepository.save(auditLog);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String action, String entityType, UUID entityId, String details, HttpServletRequest request) {
        AuditLog auditLog = new AuditLog();
        auditLog.setTenantId(TenantContext.get());
        auditLog.setUserId(currentUser.id());
        auditLog.setUsername(currentUser.username());
        auditLog.setAction(action);
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setDetails(details);
        if (request != null) {
            auditLog.setIpAddress(clientIp(request));
        }
        auditLogRepository.save(auditLog);
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
