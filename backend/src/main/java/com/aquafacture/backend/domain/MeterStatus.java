package com.aquafacture.backend.domain;

/**
 * MeterStatus — enumerated values used by the domain model.
 */
public enum MeterStatus {

    /** Compteur en service. */
    ACTIVE("Actif", "Compteur en service"),
    /** Compteur retiré pour entretien. */
    MAINTENANCE("En maintenance", "Compteur retiré pour entretien"),
    /** Compteur remplacé par un nouveau. */
    REPLACED("Remplacé", "Compteur remplacé par un nouveau"),
    /** Compteur hors service. */
    INACTIVE("Inactif", "Compteur hors service");

    private final String label;
    private final String description;

    MeterStatus(String label, String description) {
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
