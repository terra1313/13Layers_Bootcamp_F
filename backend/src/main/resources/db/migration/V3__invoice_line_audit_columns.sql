-- =====================================================================
-- Les lignes de facture héritent de TenantEntity, qui porte les horodatages
-- d'audit. La table initiale les avait oubliés : on les ajoute ici pour que
-- la validation Hibernate (ddl-auto=validate) passe au démarrage.
-- =====================================================================

ALTER TABLE invoice_lines
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
