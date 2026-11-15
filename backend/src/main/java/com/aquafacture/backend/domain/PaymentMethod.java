package com.aquafacture.backend.domain;

/**
 * PaymentMethod — enumerated values used by the domain model.
 */
public enum PaymentMethod {

    /** Règlement en espèces. */
    CASH("Espèces", "Règlement en espèces"),
    /** Règlement par mobile money. */
    MOBILE_MONEY("Mobile money", "Règlement par mobile money"),
    /** Règlement par virement. */
    BANK_TRANSFER("Virement bancaire", "Règlement par virement"),
    /** Règlement par chèque. */
    CHECK("Chèque", "Règlement par chèque"),
    /** Autre mode de règlement. */
    OTHER("Autre", "Autre mode de règlement");

    private final String label;
    private final String description;

    PaymentMethod(String label, String description) {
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
