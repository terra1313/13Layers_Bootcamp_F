package com.aquafacture.backend.web;

import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.pdf.ReportPdfService;
import com.aquafacture.backend.service.ReportService;
import com.aquafacture.backend.service.SettingsService;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.ReportDtos;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * Rapports de consommation et tableau de bord.
 */
@RestController
@RequestMapping("/reports")
public class ReportController {

    private final ReportService reportService;
    private final ReportPdfService reportPdfService;
    private final SettingsService settingsService;
    private final TenantRepository tenantRepository;

    public ReportController(ReportService reportService,
                            ReportPdfService reportPdfService,
                            SettingsService settingsService,
                            TenantRepository tenantRepository) {
        this.reportService = reportService;
        this.reportPdfService = reportPdfService;
        this.settingsService = settingsService;
        this.tenantRepository = tenantRepository;
    }

    /** Consommation mensuelle, consommateur par consommateur. */
    @GetMapping("/monthly-consumption")
    public List<ReportDtos.ConsumerMonthlyConsumption> monthlyConsumption(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        LocalDate today = LocalDate.now();
        int targetYear = year != null ? year : today.getYear();
        int targetMonth = month != null ? month : today.getMonthValue();
        return reportService.monthlyConsumption(targetYear, targetMonth);
    }

    /** Rapport mensuel imprimable (PDF) : consommation et situation financière de chaque client. */
    @GetMapping(value = "/monthly-consumption/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> monthlyConsumptionPdf(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        LocalDate today = LocalDate.now();
        int targetYear = year != null ? year : today.getYear();
        int targetMonth = month != null ? month : today.getMonthValue();

        List<ReportDtos.ConsumerMonthlyConsumption> rows =
                reportService.monthlyConsumption(targetYear, targetMonth);
        TenantSettings settings = settingsService.getOrCreate();
        Tenant tenant = tenantRepository.findById(TenantContext.require())
                .orElseThrow(() -> new com.aquafacture.backend.common.exception.BusinessException(
                        "Organisation introuvable.", 404));

        byte[] pdf = reportPdfService.renderMonthlyReport(
                targetYear, targetMonth, rows, tenant, settings);
        String fileName = "rapport-mensuel-%d-%02d.pdf".formatted(targetYear, targetMonth);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    /** Rapport global de consommation par consommateur sur une période. */
    @GetMapping("/consumption-by-client")
    public ReportDtos.GlobalConsumptionReport consumptionByClient(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.consumptionByClient(from, to);
    }

    /** Statistiques globales affichées sur le tableau de bord. */
    @GetMapping("/dashboard")
    public ReportDtos.DashboardSummary dashboard() {
        return reportService.dashboard();
    }
}
