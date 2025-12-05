-- USERS & AUTH
CREATE TABLE IF NOT EXISTS villages (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    block       VARCHAR(100),
    district    VARCHAR(100) NOT NULL,
    state       VARCHAR(100) NOT NULL,
    pincode     VARCHAR(10),
    latitude    DECIMAL(9,6),
    longitude   DECIMAL(9,6)
);

CREATE TABLE IF NOT EXISTS users (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    phone       VARCHAR(15) UNIQUE NOT NULL,
    email       VARCHAR(150) UNIQUE,
    password    VARCHAR(255) NOT NULL,          -- BCrypt encoded
    role        VARCHAR(30) NOT NULL,            -- VILLAGER | FARMER | PANCHAYAT_ADMIN | AUDITOR
    village_id  BIGINT REFERENCES villages(id),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- MODULE A: GRIEVANCES
CREATE TABLE IF NOT EXISTS grievance_tickets (
    id              BIGSERIAL PRIMARY KEY,
    reporter_id     BIGINT NOT NULL REFERENCES users(id),
    village_id      BIGINT NOT NULL REFERENCES villages(id),
    category        VARCHAR(50) NOT NULL,     -- ROAD | WATER | POWER | OTHER
    description     TEXT NOT NULL,
    photo_url       VARCHAR(500),
    latitude        DECIMAL(9,6),
    longitude       DECIMAL(9,6),
    status          VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',  -- SUBMITTED | VERIFIED | IN_PROGRESS | RESOLVED | ESCALATED
    assigned_to_id  BIGINT REFERENCES users(id),
    escalated       BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS grievance_status_log (
    id              BIGSERIAL PRIMARY KEY,
    ticket_id       BIGINT NOT NULL REFERENCES grievance_tickets(id),
    changed_by_id   BIGINT NOT NULL REFERENCES users(id),
    old_status      VARCHAR(30),
    new_status      VARCHAR(30) NOT NULL,
    remarks         TEXT,
    changed_at      TIMESTAMPTZ DEFAULT NOW()
);

-- MODULE B: BUDGET & FINANCE
CREATE TABLE IF NOT EXISTS budget_entries (
    id              BIGSERIAL PRIMARY KEY,
    village_id      BIGINT NOT NULL REFERENCES villages(id),
    financial_year  VARCHAR(10) NOT NULL,      -- e.g. "2025-26"
    source          VARCHAR(100),              -- Central Govt | State Govt | Own Revenue
    total_allocated NUMERIC(15,2) NOT NULL,
    total_spent     NUMERIC(15,2) DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
    id                  BIGSERIAL PRIMARY KEY,
    village_id          BIGINT NOT NULL REFERENCES villages(id),
    budget_entry_id     BIGINT REFERENCES budget_entries(id),
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    allocated_amount    NUMERIC(15,2) NOT NULL,
    spent_amount        NUMERIC(15,2) DEFAULT 0,
    start_date          DATE,
    end_date            DATE,
    status              VARCHAR(30) DEFAULT 'PLANNED',   -- PLANNED | ONGOING | COMPLETED
    contractor_name     VARCHAR(200),
    contractor_contact  VARCHAR(50),
    completion_cert_url VARCHAR(500),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenditure_logs (
    id              BIGSERIAL PRIMARY KEY,
    project_id      BIGINT NOT NULL REFERENCES projects(id),
    amount          NUMERIC(15,2) NOT NULL,
    description     TEXT,
    voucher_url     VARCHAR(500),
    logged_by_id    BIGINT REFERENCES users(id),
    logged_at       TIMESTAMPTZ DEFAULT NOW()
);

-- MODULE C: AGRI-TECH
CREATE TABLE IF NOT EXISTS mandi_prices (
    id              BIGSERIAL PRIMARY KEY,
    commodity       VARCHAR(100) NOT NULL,
    market_name     VARCHAR(200) NOT NULL,
    state           VARCHAR(100),
    district        VARCHAR(100),
    min_price       NUMERIC(10,2),
    max_price       NUMERIC(10,2),
    modal_price     NUMERIC(10,2),
    arrival_date    DATE NOT NULL,
    fetched_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cold_storages (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(200) NOT NULL,
    village_id      BIGINT REFERENCES villages(id),
    total_capacity  INTEGER NOT NULL,    -- in tonnes
    available_slots INTEGER NOT NULL,
    price_per_day   NUMERIC(8,2),
    contact         VARCHAR(100),
    is_active       BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cold_storage_bookings (
    id              BIGSERIAL PRIMARY KEY,
    storage_id      BIGINT NOT NULL REFERENCES cold_storages(id),
    farmer_id       BIGINT NOT NULL REFERENCES users(id),
    commodity       VARCHAR(100),
    quantity_tonnes NUMERIC(8,2),
    from_date       DATE NOT NULL,
    to_date         DATE NOT NULL,
    status          VARCHAR(30) DEFAULT 'PENDING',   -- PENDING | CONFIRMED | CANCELLED
    total_cost      NUMERIC(10,2),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment_listings (
    id              BIGSERIAL PRIMARY KEY,
    owner_id        BIGINT NOT NULL REFERENCES users(id),
    name            VARCHAR(200) NOT NULL,
    type            VARCHAR(50),                    -- TRACTOR | HARVESTER | DRONE | OTHER
    description     TEXT,
    price_per_day   NUMERIC(8,2) NOT NULL,
    is_available    BOOLEAN DEFAULT TRUE,
    image_url       VARCHAR(500),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment_bookings (
    id              BIGSERIAL PRIMARY KEY,
    listing_id      BIGINT NOT NULL REFERENCES equipment_listings(id),
    renter_id       BIGINT NOT NULL REFERENCES users(id),
    from_date       DATE NOT NULL,
    to_date         DATE NOT NULL,
    total_cost      NUMERIC(10,2),
    escrow_status   VARCHAR(30) DEFAULT 'HELD',     -- HELD | RELEASED | REFUNDED
    status          VARCHAR(30) DEFAULT 'PENDING',  -- PENDING | ACTIVE | COMPLETED | CANCELLED
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS soil_health_cards (
    id              BIGSERIAL PRIMARY KEY,
    farmer_id       BIGINT NOT NULL REFERENCES users(id),
    card_number     VARCHAR(100) UNIQUE,
    issued_date     DATE,
    pdf_url         VARCHAR(500),
    metrics         JSONB,       -- { "pH": 6.5, "nitrogen": "medium", "phosphorus": "low" }
    ai_recommendation TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- MODULE D: HEALTH & SAFETY
CREATE TABLE IF NOT EXISTS blood_donors (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT UNIQUE NOT NULL REFERENCES users(id),
    blood_group     VARCHAR(5) NOT NULL,          -- A+, B-, O+, etc.
    last_donated    DATE,
    is_available    BOOLEAN DEFAULT TRUE,
    village_id      BIGINT REFERENCES villages(id)
);

CREATE TABLE IF NOT EXISTS sos_broadcasts (
    id              BIGSERIAL PRIMARY KEY,
    sent_by_id      BIGINT NOT NULL REFERENCES users(id),
    village_id      BIGINT NOT NULL REFERENCES villages(id),
    type            VARCHAR(50),        -- WEATHER | PEST | MEDICAL | OTHER
    message         TEXT NOT NULL,
    sent_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS utility_schedules (
    id              BIGSERIAL PRIMARY KEY,
    village_id      BIGINT NOT NULL REFERENCES villages(id),
    type            VARCHAR(50) NOT NULL,    -- WATER | AGRI_POWER
    day_of_week     VARCHAR(15),             -- MONDAY … SUNDAY | DAILY
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    notes           TEXT,
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
