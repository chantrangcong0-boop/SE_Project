-- Bản H2 của database/16_v2_vehicle_plate_key.sql dùng cho regression test.
ALTER TABLE vehicles ADD COLUMN plate_key VARCHAR(16)
    GENERATED ALWAYS AS (
        CASE WHEN plate_number IS NULL THEN NULL
             ELSE REPLACE(REPLACE(REPLACE(UPPER(plate_number), '-', ''), '.', ''), ' ', '')
        END);
ALTER TABLE vehicles ADD COLUMN active_plate_key VARCHAR(16)
    GENERATED ALWAYS AS (
        CASE WHEN status = 'ACTIVE' AND plate_number IS NOT NULL
             THEN REPLACE(REPLACE(REPLACE(UPPER(plate_number), '-', ''), '.', ''), ' ', '')
             ELSE NULL
        END);
CREATE UNIQUE INDEX uq_vehicles_active_plate_key ON vehicles(active_plate_key);
