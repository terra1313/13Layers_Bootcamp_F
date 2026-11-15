package com.aquafacture.backend.domain;

/**
 * ConsumerStatus — enumerated values used by the domain model.
 */
public enum ConsumerStatus {

    /** Le consommateur est desservi normalement. */
    ACTIVE("Actif", "Le consommateur est desservi normalement"),
    /** Le compteur est bloqué ou suspendu. */
    BLOCKED("Bloqué", "Le compteur est bloqué ou suspendu"),
    /** Le consommateur a résilié son contrat. */
    INACTIVE("Inactif", "Le consommateur a résilié son contrat");

    private final String label;
    private final String description;

    ConsumerStatus(String label, String description) {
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
