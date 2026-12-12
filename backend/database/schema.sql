CREATE TABLE IF NOT EXISTS users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS readings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reading_date DATE NOT NULL,
    time_slot TEXT NOT NULL,
    glucose_value INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT readings_time_slot_check CHECK (time_slot IN (
        'Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'
    )),
    CONSTRAINT readings_glucose_value_check CHECK (glucose_value BETWEEN 40 AND 600),
    -- This unique index also supports lookups by user and date.
    CONSTRAINT readings_user_date_slot_key UNIQUE (user_id, reading_date, time_slot)
);
