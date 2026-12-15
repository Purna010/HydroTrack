-- Migration V2: Tiered Tariff Plans, Bills Breakdown, and Bulk Water Purchases

-- 1. Add fixed_maintenance_charge to tariff_plans
ALTER TABLE tariff_plans 
ADD COLUMN IF NOT EXISTS fixed_maintenance_charge DOUBLE PRECISION DEFAULT 50.0;

-- 2. Create bills table with full tiered breakdown fields
CREATE TABLE IF NOT EXISTS bills (
    id BIGSERIAL PRIMARY KEY,
    household_id BIGINT REFERENCES households(id) ON DELETE CASCADE,
    billing_cycle_id BIGINT REFERENCES billing_cycles(id) ON DELETE CASCADE,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    previous_reading DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    current_reading DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    total_consumption_kl DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    rate_per_kl DOUBLE PRECISION NOT NULL DEFAULT 20.0,
    base_consumption_kl DOUBLE PRECISION DEFAULT 0.0,
    excess_consumption_kl DOUBLE PRECISION DEFAULT 0.0,
    base_rate_per_kl DOUBLE PRECISION DEFAULT 20.0,
    excess_rate_per_kl DOUBLE PRECISION DEFAULT 35.0,
    base_charges DOUBLE PRECISION DEFAULT 0.0,
    excess_charges DOUBLE PRECISION DEFAULT 0.0,
    water_charges DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    fixed_charges DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    total_amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    bill_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'UNPAID',
    paid_at TIMESTAMP,
    payment_method VARCHAR(100),
    notes VARCHAR(500),
    generated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_bill_per_household_cycle UNIQUE (household_id, billing_cycle_id)
);

-- 3. Create bulk_water_purchases table for tanker and municipal supply tracking
CREATE TABLE IF NOT EXISTS bulk_water_purchases (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
    billing_cycle_id BIGINT REFERENCES billing_cycles(id) ON DELETE SET NULL,
    source_type VARCHAR(50) NOT NULL DEFAULT 'TANKER_DELIVERY',
    vendor_name VARCHAR(150) NOT NULL,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    volume_kl DOUBLE PRECISION NOT NULL,
    unit_cost_per_kl DOUBLE PRECISION NOT NULL,
    total_cost DOUBLE PRECISION NOT NULL,
    challan_number VARCHAR(100),
    payment_status VARCHAR(50) NOT NULL DEFAULT 'PAID',
    payment_method VARCHAR(100) DEFAULT 'UPI',
    notes VARCHAR(500),
    recorded_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
