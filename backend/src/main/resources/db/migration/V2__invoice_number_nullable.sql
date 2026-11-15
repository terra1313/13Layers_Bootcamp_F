-- =====================================================================
-- Le numéro de facture n'est attribué qu'à la mise en paiement.
-- Les brouillons n'ont donc pas encore de numéro : la colonne devient
-- nullable et l'unicité est portée par un index (PostgreSQL autorise
-- plusieurs valeurs NULL dans un index unique).
-- =====================================================================

ALTER TABLE invoices ALTER COLUMN number DROP NOT NULL;

ALTER TABLE invoices DROP CONSTRAINT IF EXISTS uq_invoices_number_tenant;

CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_number_tenant
    ON invoices (tenant_id, number)
    WHERE number IS NOT NULL;
