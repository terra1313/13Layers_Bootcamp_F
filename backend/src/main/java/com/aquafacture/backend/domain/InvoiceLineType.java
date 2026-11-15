package com.aquafacture.backend.domain;

/**
 * InvoiceLineType — enumerated values used by the domain model.
 */
public enum InvoiceLineType {

    /** Lignes de consommation facturée. */
    CONSUMPTION("Consommation d'eau", "Lignes de consommation facturée"),
    /** Frais fixes de desserte. */
    FIXED_FEE("Redevance fixe", "Frais fixes de desserte"),
    /** Frais d'entretien du compteur. */
    MAINTENANCE("Entretien du compteur", "Frais d'entretien du compteur"),
    /** Pénalités pour dépassement de la date limite. */
    PENALTY("Pénalité de retard", "Pénalités pour dépassement de la date limite"),
    /** Remise accordée. */
    DISCOUNT("Remise", "Remise accordée"),
    /** Taxes et redevances additionnelles. */
    TAX("Taxe", "Taxes et redevances additionnelles");

    private final String label;
    private final String description;

    InvoiceLineType(String label, String description) {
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
