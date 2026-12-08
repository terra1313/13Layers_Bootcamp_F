-- Pénalités: montant fixe mensuel (remplace les paliers par taux/période)
ALTER TABLE tenant_settings
    ADD COLUMN penalty_monthly_amount NUMERIC(14, 2) NOT NULL DEFAULT 0;

UPDATE tenant_settings SET penalty_monthly_amount = 0;

ALTER TABLE tenant_settings DROP CONSTRAINT IF EXISTS ck_settings_penalty_base;
ALTER TABLE tenant_settings DROP COLUMN IF EXISTS penalty_rate;
ALTER TABLE tenant_settings DROP COLUMN IF EXISTS penalty_period_days;
ALTER TABLE tenant_settings DROP COLUMN IF EXISTS penalty_base;
ALTER TABLE tenant_settings DROP COLUMN IF EXISTS penalty_max_periods;
