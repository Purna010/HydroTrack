CREATE TABLE apartments (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500) NOT NULL,
    total_flats INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE households (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT REFERENCES apartments(id) ON DELETE CASCADE,
    flat_number VARCHAR(50) NOT NULL,
    flat_size_sqft DOUBLE PRECISION NOT NULL,
    occupancy_count INT DEFAULT 0,
    meter_number VARCHAR(100) UNIQUE,
    meter_status VARCHAR(50) DEFAULT 'ACTIVE',
    initial_meter_reading DOUBLE PRECISION DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_flat_per_apartment UNIQUE (apartment_id, flat_number)
);

CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL, -- 'ADMIN', 'RESIDENT'
    household_id BIGINT REFERENCES households(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tariff_plans (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT REFERENCES apartments(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    base_rate DOUBLE PRECISION NOT NULL,
    base_threshold_kl DOUBLE PRECISION NOT NULL,
    excess_rate DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE billing_cycles (
    id BIGSERIAL PRIMARY KEY,
    apartment_id BIGINT REFERENCES apartments(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE water_usage_logs (
    id BIGSERIAL PRIMARY KEY,
    household_id BIGINT REFERENCES households(id) ON DELETE CASCADE,
    billing_cycle_id BIGINT REFERENCES billing_cycles(id) ON DELETE CASCADE,
    reading_date DATE NOT NULL,
    meter_reading DOUBLE PRECISION NOT NULL,
    consumption DOUBLE PRECISION NOT NULL,
    logged_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_reading_per_household_date UNIQUE (household_id, reading_date)
);
