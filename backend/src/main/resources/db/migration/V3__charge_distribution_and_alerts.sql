-- Migration V3: Charge Distribution Columns, Alerts Engine, and Alert Settings

-- 1. Add shared area allocation and adjustments to bills
ALTER TABLE bills
ADD COLUMN IF NOT EXISTS shared_area_allocation DOUBLE PRECISION DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS adjustments DOUBLE PRECISION DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS distribution_method VARCHAR(50) DEFAULT 'TIERED_TARIFF';

-- 2. Create alert_settings table
CREATE TABLE IF NOT EXISTS alert_settings (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT NOT NULL UNIQUE REFERENCES apartments(id) ON DELETE CASCADE,
    daily_threshold_kl DOUBLE PRECISION NOT NULL DEFAULT 1.5,
    sigma_multiplier DOUBLE PRECISION NOT NULL DEFAULT 2.0,
    email_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
    household_id BIGINT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'WARNING',
    title VARCHAR(200) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    consumption DOUBLE PRECISION,
    baseline_mean DOUBLE PRECISION,
    baseline_std_dev DOUBLE PRECISION,
    threshold_value DOUBLE PRECISION,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    resolved_by BIGINT REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_alerts_apartment_status ON alerts(apartment_id, status);
CREATE INDEX IF NOT EXISTS idx_alerts_household ON alerts(household_id);
