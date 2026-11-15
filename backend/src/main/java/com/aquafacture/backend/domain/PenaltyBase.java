package com.aquafacture.backend.domain;

/**
 * PenaltyBase — enumerated values used by the domain model.
 */
public enum PenaltyBase {

    /** La pénalité est calculée sur le solde restant. */
    BALANCE("Solde restant dû", "La pénalité est calculée sur le solde restant"),
    /** La pénalité est calculée sur le montant total. */
    TOTAL("Montant total de la facture", "La pénalité est calculée sur le montant total");

    private final String label;
    private final String description;

    PenaltyBase(String label, String description) {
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
