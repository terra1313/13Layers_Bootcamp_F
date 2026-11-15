package com.aquafacture.backend.config;

import com.aquafacture.backend.domain.Consumer;
import com.aquafacture.backend.domain.ConsumerRepository;
import com.aquafacture.backend.domain.ConsumerStatus;
import com.aquafacture.backend.domain.Meter;
import com.aquafacture.backend.domain.MeterRepository;
import com.aquafacture.backend.domain.Reading;
import com.aquafacture.backend.domain.ReadingRepository;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.domain.TenantSettingsRepository;
import com.aquafacture.backend.security.AppUser;
import com.aquafacture.backend.security.AppUserRepository;
import com.aquafacture.backend.security.Role;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.tenant.TenantContext;
import com.aquafacture.backend.tenant.TenantRepository;
import com.aquafacture.backend.web.dto.ConsumerDtos;
import com.aquafacture.backend.web.dto.InvoiceDtos;
import com.aquafacture.backend.web.dto.MeterDtos;
import com.aquafacture.backend.web.dto.ReadingDtos;
import com.aquafacture.backend.service.ConsumerService;
import com.aquafacture.backend.service.InvoiceService;
import com.aquafacture.backend.service.MeterService;
import com.aquafacture.backend.service.PaymentService;
import com.aquafacture.backend.service.ReadingService;
import com.aquafacture.backend.web.dto.PaymentDtos;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Jeu de données de démonstration, activé par {@code app.demo-data.enabled=true}.
 *
 * <p>Il crée deux organisations (pour illustrer l'isolation multi-tenant), les comptes
 * utilisateurs associés, des consommateurs, des compteurs, des relevés et des factures
 * (dont une en retard de paiement pour illustrer les pénalités).</p>
 */
@Component
@ConditionalOnProperty(name = "app.demo-data.enabled", havingValue = "true")
public class DemoDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    private final TenantRepository tenantRepository;
    private final TenantSettingsRepository settingsRepository;
    private final AppUserRepository userRepository;
    private final ConsumerRepository consumerRepository;
    private final MeterRepository meterRepository;
    private final ReadingRepository readingRepository;
    private final PasswordEncoder passwordEncoder;
    private final ConsumerService consumerService;
    private final MeterService meterService;
    private final ReadingService readingService;
    private final InvoiceService invoiceService;
    private final PaymentService paymentService;

    public DemoDataInitializer(TenantRepository tenantRepository,
                                TenantSettingsRepository settingsRepository,
                                AppUserRepository userRepository,
                                ConsumerRepository consumerRepository,
                                MeterRepository meterRepository,
                                ReadingRepository readingRepository,
                                PasswordEncoder passwordEncoder,
                                ConsumerService consumerService,
                                MeterService meterService,
                                ReadingService readingService,
                                InvoiceService invoiceService,
                                PaymentService paymentService) {
        this.tenantRepository = tenantRepository;
        this.settingsRepository = settingsRepository;
        this.userRepository = userRepository;
        this.consumerRepository = consumerRepository;
        this.meterRepository = meterRepository;
        this.readingRepository = readingRepository;
        this.passwordEncoder = passwordEncoder;
        this.consumerService = consumerService;
        this.meterService = meterService;
        this.readingService = readingService;
        this.invoiceService = invoiceService;
        this.paymentService = paymentService;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (tenantRepository.count() > 0) {
            log.info("Des données existent déjà : initialisation de démonstration ignorée.");
            return;
        }

        createPlatformAdmin();

        UUID sahelId = createTenant("forage-sahel", "Forage Sahel SARL", "Dakar, Sénégal", "sahel");
        UUID karaId = createTenant("forage-kara", "Forage Kara", "Kara, Togo", "kara");

        try {
            TenantContext.set(sahelId);
            seedTenantData("Sahel");
            TenantContext.set(karaId);
            seedTenantData("Kara");
        } finally {
            TenantContext.clear();
        }

        log.info("""

                ┌────────────────────────────────────────────────────────────┐
                │  AquaFacture — jeu de démonstration créé                 │
                ├────────────────────────────────────────────────────────────┤
                │  Plateforme   : admin          / Admin@123                │
                │  Forage Sahel : sahel          / Sahel@123  (code: forage-sahel)
                │  Forage Kara  : kara           / Kara@123   (code: forage-kara)
                └────────────────────────────────────────────────────────────┘
                """);
    }

    // ------------------------------------------------------------------ Création

    private void createPlatformAdmin() {
        AppUser admin = new AppUser();
        admin.setTenantId(null);
        admin.setUsername("admin");
        admin.setFullName("Administrateur Plateforme");
        admin.setEmail("admin@aquafacture.local");
        admin.setRole(Role.SUPER_ADMIN);
        admin.setActive(true);
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        userRepository.save(admin);
    }

    private UUID createTenant(String code, String name, String address, String adminUsername) {
        Tenant tenant = new Tenant();
        tenant.setCode(code);
        tenant.setName(name);
        tenant.setLegalName(name);
        tenant.setAddress(address);
        tenant.setPhone("+221 77 000 00 00");
        tenant.setEmail(code + "@aquafacture.local");
        tenant.setCurrency("XOF");
        tenant.setLocale("fr");
        tenant.setActive(true);
        Tenant saved = tenantRepository.save(tenant);

        TenantSettings settings = new TenantSettings();
        settings.setTenantId(saved.getId());
        settings.setUnitPrice(new BigDecimal("150.00"));
        settings.setFixedFee(new BigDecimal("500.00"));
        settings.setMeterMaintenanceFee(new BigDecimal("1000.00"));
        settings.setTaxRate(BigDecimal.ZERO);
        settings.setPenaltyRate(new BigDecimal("2.00"));
        settings.setPenaltyPeriodDays(10);
        settings.setPaymentDelayDays(30);
        settings.setInvoicePrefix("FA");
        settings.setReceiptPrefix("REC");
        settings.setCurrency("XOF");
        settings.setLanguage("fr");
        settings.setWaterUnitLabel("m³");
        settings.setInvoiceNote("Consommation relevée au compteur du consommateur.");
        settings.setInvoiceFooter("Forage Sahel SARL — Capital social 10 000 000 FCFA — Dakar, Sénégal.");
        settingsRepository.save(settings);

        AppUser admin = new AppUser();
        admin.setTenantId(saved.getId());
        admin.setUsername(adminUsername);
        admin.setFullName("Administrateur " + name);
        admin.setEmail(adminUsername + "@aquafacture.local");
        admin.setRole(Role.TENANT_ADMIN);
        admin.setActive(true);
        admin.setPasswordHash(passwordEncoder.encode(capitalize(adminUsername) + "@123"));
        userRepository.save(admin);

        return saved.getId();
    }

    // ------------------------------------------------------------------ Données métier

    private void seedTenantData(String label) {
        String[][] consumers = {
                {"Moussa", "Diop", "77 123 45 67", "Médina", "CMP-001"},
                {"Awa", "Ndiaye", "78 987 65 43", "Plateau", "CMP-002"},
                {"Koffi", "Mensah", "76 555 44 33", "Fann", "CMP-003"},
                {"Fatou", "Sow", "70 111 22 33", "Hann", "CMP-004"}
        };

        List<UUID> consumerIds = new java.util.ArrayList<>();
        List<UUID> meterIds = new java.util.ArrayList<>();

        for (int index = 0; index < consumers.length; index++) {
            String[] consumer = consumers[index];

            UUID meterId = meterService.create(new MeterDtos.MeterRequest(
                    "COMP-" + label.toUpperCase() + "-" + (1000 + index),
                    "A_COMPTEUR",
                    15,
                    LocalDate.now().minusYears(2),
                    LocalDate.now().minusMonths(3),
                    LocalDate.now().plusMonths(3),
                    com.aquafacture.backend.domain.MeterStatus.ACTIVE,
                    null)).id();
            meterIds.add(meterId);

            UUID consumerId = consumerService.create(new ConsumerDtos.ConsumerRequest(
                    consumer[4],
                    consumer[0],
                    consumer[1],
                    consumer[2],
                    consumer[0].toLowerCase() + "." + consumer[1].toLowerCase() + "@example.com",
                    "Lot " + (10 + index) + ", " + consumer[3],
                    consumer[3],
                    LocalDate.now().minusYears(2),
                    meterId,
                    ConsumerStatus.ACTIVE,
                    "Consommateur de démonstration")).consumer().id();
            consumerIds.add(consumerId);
        }

        LocalDate today = LocalDate.now();
        for (int index = 0; index < consumerIds.size(); index++) {
            UUID consumerId = consumerIds.get(index);
            UUID meterId = meterIds.get(index);

            // Relevé du mois précédent.
            BigDecimal previousIndex = new BigDecimal(100 + index * 10);
            BigDecimal currentIndex = previousIndex.add(new BigDecimal(12 + index * 3));

            ReadingDtos.ReadingSummary reading = readingService.create(new ReadingDtos.ReadingRequest(
                    meterId, consumerId, previousIndex, currentIndex,
                    today.minusMonths(1).withDayOfMonth(1),
                    today.minusMonths(1).withDayOfMonth(today.minusMonths(1).lengthOfMonth()),
                    today.minusMonths(1).withDayOfMonth(today.minusMonths(1).lengthOfMonth()),
                    "Relevé de démonstration"));

            InvoiceDtos.InvoiceDetail invoice = invoiceService.create(new InvoiceDtos.InvoiceRequest(
                    consumerId, reading.id(), today.minusMonths(1).withDayOfMonth(5),
                    today.plusDays(5), null, null, null,
                    null, null, null, null, null, "Facture de démonstration"));
            invoiceService.issue(invoice.id());

            // Une facture en retard pour illustrer les pénalités de retard.
            if (index == 1) {
                InvoiceDtos.InvoiceDetail late = invoiceService.create(new InvoiceDtos.InvoiceRequest(
                        consumerId, null, today.minusMonths(2).withDayOfMonth(5),
                        today.minusDays(25), new BigDecimal("18"), null, null,
                        null, null, null, null, null, "Facture échue : pénalités de retard"));
                invoiceService.issue(late.id());
                paymentService.create(new PaymentDtos.PaymentRequest(
                        late.id(), new BigDecimal("1000"), today.minusDays(10),
                        com.aquafacture.backend.domain.PaymentMethod.CASH,
                        null, "Versement partiel sur facture échue"));
            } else if (index == 0) {
                InvoiceDtos.InvoiceDetail paid = invoiceService.create(new InvoiceDtos.InvoiceRequest(
                        consumerId, null, today.minusMonths(2).withDayOfMonth(5),
                        today.plusDays(20), new BigDecimal("15"), null, null,
                        null, null, null, null, null, "Facture réglée"));
                invoiceService.issue(paid.id());
                paymentService.create(new PaymentDtos.PaymentRequest(
                        paid.id(), paid.totalAmount(), today.minusDays(2),
                        com.aquafacture.backend.domain.PaymentMethod.MOBILE_MONEY,
                        "TRX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(),
                        "Règlement intégral de démonstration"));
            }
        }

        // Blocage d'un consommateur pour illustrer la fonction de blocage.
        consumerService.setStatus(consumerIds.get(3), ConsumerStatus.BLOCKED);
    }

    private static String capitalize(String value) {
        return value.isEmpty() ? value : Character.toUpperCase(value.charAt(0)) + value.substring(1);
    }
}
