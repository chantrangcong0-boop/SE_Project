-- Bản H2 của database/17_v2_row_version.sql cho các bảng tạo từ file SQL.
-- `apartments` và `residents` do Hibernate tạo theo entity trong test.
ALTER TABLE fee_types ADD COLUMN IF NOT EXISTS version INT DEFAULT 0 NOT NULL;
ALTER TABLE billing_periods ADD COLUMN IF NOT EXISTS version INT DEFAULT 0 NOT NULL;
