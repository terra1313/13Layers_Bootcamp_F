package com.aquafacture.backend.domain;

import com.aquafacture.backend.common.domain.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

import java.math.BigDecimal;

/**
 * Paramètres de facturation et de personnalisation d'un propriétaire de forage.
 *
 * <p>Ces valeurs pilotent le calcul des factures (prix du m³, frais fixes, entretien du
 * compteur, pénalités de retard, taxes) et l'identité visuelle des documents imprimés
 * (logo, couleurs, mentions, pied de page).</p>
 *
 * <p>La règle de pénalité : tous les {@code penalty_period_days} jours dépassant la date
 * limite de paiement, un palier de pénalité est appliqué. Le nombre de paliers est
 * {@code floor(jours_de_retard / penalty_period_days)}, plafonné par
 * {@code penalty_max_periods} lorsqu'il est renseigné.</p>
 */
@Entity
@Table(name = "tenant_settings")
public class TenantSettings extends TenantEntity {

    // ---------------------------------------------------------------- Facturation

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice = new BigDecimal("150.00");

    @Column(name = "fixed_fee", nullable = false, precision = 14, scale = 2)
    private BigDecimal fixedFee = BigDecimal.ZERO;

    @Column(name = "meter_maintenance_fee", nullable = false, precision = 14, scale = 2)
    private BigDecimal meterMaintenanceFee = BigDecimal.ZERO;

    @Column(name = "minimum_billable_consumption", nullable = false, precision = 12, scale = 2)
    private BigDecimal minimumBillableConsumption = BigDecimal.ZERO;

    @Column(name = "discount_amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "tax_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal taxRate = BigDecimal.ZERO;

    @Column(name = "tax_label", length = 120)
    private String taxLabel;

    // ---------------------------------------------------------------- Pénalités

    @Column(name = "penalty_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal penaltyRate = new BigDecimal("2.00");

    @Column(name = "penalty_period_days", nullable = false)
    private int penaltyPeriodDays = 10;

    @Enumerated(EnumType.STRING)
    @Column(name = "penalty_base", nullable = false, length = 20)
    private PenaltyBase penaltyBase = PenaltyBase.BALANCE;

    @Column(name = "penalty_max_periods")
    private Integer penaltyMaxPeriods;

    // ---------------------------------------------------------------- Cycle de facturation

    @Column(name = "payment_delay_days", nullable = false)
    private int paymentDelayDays = 30;

    @Column(name = "invoice_prefix", nullable = false, length = 20)
    private String invoicePrefix = "FA";

    @Column(name = "receipt_prefix", nullable = false, length = 20)
    private String receiptPrefix = "REC";

    @Column(name = "next_invoice_sequence", nullable = false)
    private long nextInvoiceSequence = 1;

    @Column(name = "next_receipt_sequence", nullable = false)
    private long nextReceiptSequence = 1;

    @Column(name = "next_consumer_sequence", nullable = false)
    private long nextConsumerSequence = 1;

    // ---------------------------------------------------------------- Personnalisation

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "accent_color", length = 20)
    private String accentColor = "#0E7C86";

    @Column(name = "invoice_footer", columnDefinition = "text")
    private String invoiceFooter;

    @Column(name = "invoice_note", columnDefinition = "text")
    private String invoiceNote;

    @Column(name = "water_unit_label", length = 20)
    private String waterUnitLabel = "m³";

    @Column(name = "language", nullable = false, length = 10)
    private String language = "fr";

    @Column(name = "currency", nullable = false, length = 10)
    private String currency = "XOF";

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public BigDecimal getFixedFee() {
        return fixedFee;
    }

    public void setFixedFee(BigDecimal fixedFee) {
        this.fixedFee = fixedFee;
    }

    public BigDecimal getMeterMaintenanceFee() {
        return meterMaintenanceFee;
    }

    public void setMeterMaintenanceFee(BigDecimal meterMaintenanceFee) {
        this.meterMaintenanceFee = meterMaintenanceFee;
    }

    public BigDecimal getMinimumBillableConsumption() {
        return minimumBillableConsumption;
    }

    public void setMinimumBillableConsumption(BigDecimal minimumBillableConsumption) {
        this.minimumBillableConsumption = minimumBillableConsumption;
    }

    public BigDecimal getDiscountAmount() {
        return discountAmount;
    }

    public void setDiscountAmount(BigDecimal discountAmount) {
        this.discountAmount = discountAmount;
    }

    public BigDecimal getTaxRate() {
        return taxRate;
    }

    public void setTaxRate(BigDecimal taxRate) {
        this.taxRate = taxRate;
    }

    public String getTaxLabel() {
        return taxLabel;
    }

    public void setTaxLabel(String taxLabel) {
        this.taxLabel = taxLabel;
    }

    public BigDecimal getPenaltyRate() {
        return penaltyRate;
    }

    public void setPenaltyRate(BigDecimal penaltyRate) {
        this.penaltyRate = penaltyRate;
    }

    public int getPenaltyPeriods() {
        return penaltyPeriodDays;
    }

    public void setPenaltyPeriodDays(int penaltyPeriodDays) {
        this.penaltyPeriodDays = penaltyPeriodDays;
    }

    public PenaltyBase getPenaltyBase() {
        return penaltyBase;
    }

    public void setPenaltyBase(PenaltyBase penaltyBase) {
        this.penaltyBase = penaltyBase;
    }

    public Integer getPenaltyMaxPeriods() {
        return penaltyMaxPeriods;
    }

    public void setPenaltyMaxPeriods(Integer penaltyMaxPeriods) {
        this.penaltyMaxPeriods = penaltyMaxPeriods;
    }

    public int getPaymentDelayDays() {
        return paymentDelayDays;
    }

    public void setPaymentDelayDays(int paymentDelayDays) {
        this.paymentDelayDays = paymentDelayDays;
    }

    public String getInvoicePrefix() {
        return invoicePrefix;
    }

    public void setInvoicePrefix(String invoicePrefix) {
        this.invoicePrefix = invoicePrefix;
    }

    public String getReceiptPrefix() {
        return receiptPrefix;
    }

    public void setReceiptPrefix(String receiptPrefix) {
        this.receiptPrefix = receiptPrefix;
    }

    public long getNextInvoiceSequence() {
        return nextInvoiceSequence;
    }

    public void setNextInvoiceSequence(long nextInvoiceSequence) {
        this.nextInvoiceSequence = nextInvoiceSequence;
    }

    public long getNextReceiptSequence() {
        return nextReceiptSequence;
    }

    public void setNextReceiptSequence(long nextReceiptSequence) {
        this.nextReceiptSequence = nextReceiptSequence;
    }

    public long getNextConsumerSequence() {
        return nextConsumerSequence;
    }

    public void setNextConsumerSequence(long nextConsumerSequence) {
        this.nextConsumerSequence = nextConsumerSequence;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public String getAccentColor() {
        return accentColor;
    }

    public void setAccentColor(String accentColor) {
        this.accentColor = accentColor;
    }

    public String getInvoiceFooter() {
        return invoiceFooter;
    }

    public void setInvoiceFooter(String invoiceFooter) {
        this.invoiceFooter = invoiceFooter;
    }

    public String getInvoiceNote() {
        return invoiceNote;
    }

    public void setInvoiceNote(String invoiceNote) {
        this.invoiceNote = invoiceNote;
    }

    public String getWaterUnitLabel() {
        return waterUnitLabel;
    }

    public void setWaterUnitLabel(String waterUnitLabel) {
        this.waterUnitLabel = waterUnitLabel;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }
}
