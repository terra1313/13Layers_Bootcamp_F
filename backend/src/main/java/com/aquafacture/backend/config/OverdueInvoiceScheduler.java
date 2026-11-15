package com.aquafacture.backend.config;

import com.aquafacture.backend.service.InvoiceService;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Tâche planifiée : bascule en « impayée » les factures dont la date limite de paiement est
 * dépassée et recalcule les pénalités de retard.
 *
 * <p>Exécution quotidienne à 00 h 15 (heure du serveur) et toutes les heures pendant la
 * journée pour que les écritures tardives soient prises en compte rapidement.</p>
 */
@Component
public class OverdueInvoiceScheduler {

    private static final Logger log = LoggerFactory.getLogger(OverdueInvoiceScheduler.class);

    private final TenantRepository tenantRepository;
    private final InvoiceService invoiceService;

    public OverdueInvoiceScheduler(TenantRepository tenantRepository, InvoiceService invoiceService) {
        this.tenantRepository = tenantRepository;
        this.invoiceService = invoiceService;
    }

    @Scheduled(cron = "0 15 0 * * *")
    public void refreshAllTenants() {
        LocalDate today = LocalDate.now();
        List<Tenant> tenants = tenantRepository.findByActiveTrueOrderByNameAsc();
        int total = 0;
        for (Tenant tenant : tenants) {
            try {
                total += refresh(tenant.getId(), today);
            } catch (RuntimeException exception) {
                log.error("Actualisation des impayés impossible pour l'organisation {} : {}",
                        tenant.getCode(), exception.getMessage());
            }
        }
        if (total > 0) {
            log.info("{} facture(s) passée(s) en impayé ou actualisée(s).", total);
        }
    }

    /** Exécution à la demande pour une organisation (bouton « actualiser » du tableau de bord). */
    @Transactional
    public int refresh(UUID tenantId, LocalDate today) {
        return invoiceService.refreshOverdue(tenantId, today);
    }
}
