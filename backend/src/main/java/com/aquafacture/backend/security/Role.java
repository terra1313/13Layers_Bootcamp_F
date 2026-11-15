package com.aquafacture.backend.security;

/**
 * Profils utilisateurs de l'application.
 */
public enum Role {

    /** Administrateur de la plateforme : administre l'ensemble des propriétaires de forage. */
    SUPER_ADMIN,

    /** Propriétaire / gérant d'un forage : administrateur de son organisation. */
    TENANT_ADMIN,

    /** Comptable : saisie des règlements et rapports, sans modification des paramètres. */
    ACCOUNTANT,

    /** Agent de recouvrement : relève les compteurs et encaisse les règlements. */
    AGENT,

    /** Lecture seule : consultation du tableau de bord et des factures. */
    VIEWER;

    public String authority() {
        return "ROLE_" + name();
    }
}
