package com.aquafacture.backend.web;

import com.aquafacture.backend.service.ReportService;
import com.aquafacture.backend.web.dto.ReportDtos;
import org.springframework.format.annotation.DateTimeFormat;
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

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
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
