package com.aquafacture.backend.domain;

/**
 * InvoiceStatus — enumerated values used by the domain model.
 */
public enum InvoiceStatus {

    /** Facture modifiable, non communiquée au client. */
    DRAFT("Brouillon", "Facture modifiable, non communiquée au client"),
    /** Facture émise, en attente de règlement. */
    PENDING_PAYMENT("À payer", "Facture émise, en attente de règlement"),
    /** Facture entièrement réglée. */
    PAID("Payée", "Facture entièrement réglée"),
    /** Facture dont la date limite de paiement est dépassée. */
    OVERDUE("Impayée", "Facture dont la date limite de paiement est dépassée"),
    /** Facture annulée. */
    CANCELLED("Annulée", "Facture annulée");

    private final String label;
    private final String description;

    InvoiceStatus(String label, String description) {
        this.label = label;
        this.description = description;
    }

    public String getLabel() {
        return label;
    }

    public String getDescription() {
        return description;
    }
}
