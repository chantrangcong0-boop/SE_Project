-- MySQL 8.4. HT3.11 · Bảng mới cho phạm vi BlueMoon. Chạy sau 10_ht3_completion.sql.
-- File chỉ gồm CREATE TABLE IF NOT EXISTS để chạy lại an toàn và để test H2 (MODE=MySQL) dùng chung.
-- Phần sửa bảng cũ (cột nhân khẩu, cách tính phí mới) nằm ở 13_ht3_bluemoon_alter.sql.

-- Tạm trú (TEMP_RESIDENCE) và tạm vắng (TEMP_ABSENCE) của một cư dân.
CREATE TABLE IF NOT EXISTS resident_registrations (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    resident_id BIGINT NOT NULL,
    kind VARCHAR(16) NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NULL,
    address VARCHAR(255) NULL,
    reason VARCHAR(500) NOT NULL,
    created_by BIGINT NOT NULL,
    created_at_utc DATETIME(6) NOT NULL,
    CONSTRAINT fk_registrations_resident FOREIGN KEY (resident_id) REFERENCES residents(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_registrations_actor FOREIGN KEY (created_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_registrations_kind CHECK (kind IN ('TEMP_RESIDENCE', 'TEMP_ABSENCE')),
    CONSTRAINT ck_registrations_dates CHECK (ends_on IS NULL OR ends_on >= starts_on),
    CONSTRAINT ck_registrations_reason CHECK (CHAR_LENGTH(TRIM(reason)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Lịch sử biến động nhân khẩu. Chỉ thêm, không sửa, không xóa.
CREATE TABLE IF NOT EXISTS resident_events (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    resident_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    event_type VARCHAR(24) NOT NULL,
    occurred_on DATE NOT NULL,
    detail VARCHAR(255) NULL,
    actor_id BIGINT NOT NULL,
    recorded_at_utc DATETIME(6) NOT NULL,
    CONSTRAINT fk_resident_events_resident FOREIGN KEY (resident_id) REFERENCES residents(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_resident_events_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_resident_events_actor FOREIGN KEY (actor_id) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_resident_events_type CHECK (event_type IN ('MOVED_IN', 'MOVED_OUT', 'HEAD_ASSIGNED',
        'HEAD_REMOVED', 'PROFILE_UPDATED', 'TEMP_RESIDENCE', 'TEMP_ABSENCE', 'REGISTRATION_ENDED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Phương tiện của căn hộ, dùng để tính phí gửi xe.
CREATE TABLE IF NOT EXISTS vehicles (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    apartment_id BIGINT NOT NULL,
    vehicle_type VARCHAR(12) NOT NULL,
    plate_number VARCHAR(16) NULL,
    description VARCHAR(120) NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE',
    registered_on DATE NOT NULL,
    removed_on DATE NULL,
    created_by BIGINT NOT NULL,
    CONSTRAINT fk_vehicles_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_vehicles_actor FOREIGN KEY (created_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_vehicles_type CHECK (vehicle_type IN ('MOTORBIKE', 'CAR', 'BICYCLE')),
    CONSTRAINT ck_vehicles_plate CHECK (vehicle_type = 'BICYCLE' OR plate_number IS NOT NULL),
    CONSTRAINT ck_vehicles_status CHECK (
        (status = 'ACTIVE' AND removed_on IS NULL)
        OR (status = 'REMOVED' AND removed_on IS NOT NULL AND removed_on >= registered_on))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Đợt vận động đóng góp tự nguyện (quỹ từ thiện, quỹ vì người nghèo, ...).
CREATE TABLE IF NOT EXISTS donation_campaigns (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(1000) NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'OPEN',
    created_by BIGINT NOT NULL,
    created_at_utc DATETIME(6) NOT NULL,
    closed_at_utc DATETIME(6) NULL,
    CONSTRAINT fk_campaigns_actor FOREIGN KEY (created_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_campaigns_status CHECK (status IN ('OPEN', 'CLOSED')),
    CONSTRAINT ck_campaigns_dates CHECK (ends_on IS NULL OR ends_on >= starts_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Mỗi lần một căn hộ đóng góp. Chỉ thêm; số tiền tùy tâm nên không có khoản phải thu.
CREATE TABLE IF NOT EXISTS donations (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    campaign_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    amount_vnd DECIMAL(18,0) NOT NULL,
    payment_method VARCHAR(16) NOT NULL,
    contributor_name VARCHAR(120) NULL,
    note VARCHAR(1000) NULL,
    client_request_id VARCHAR(128) NOT NULL,
    recorded_at_utc DATETIME(6) NOT NULL,
    recorded_by BIGINT NOT NULL,
    CONSTRAINT fk_donations_campaign FOREIGN KEY (campaign_id) REFERENCES donation_campaigns(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_donations_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_donations_actor FOREIGN KEY (recorded_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT uq_donations_request UNIQUE (campaign_id, client_request_id),
    CONSTRAINT ck_donations_amount CHECK (amount_vnd > 0),
    CONSTRAINT ck_donations_method CHECK (payment_method IN ('CASH', 'TRANSFER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Chỉ số tiêu thụ (điện, nước, ...) của căn hộ trong kỳ, cho loại phí thu hộ tính theo chỉ số.
CREATE TABLE IF NOT EXISTS utility_readings (
    billing_period_id BIGINT NOT NULL,
    fee_type_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    recorded_by BIGINT NOT NULL,
    recorded_at_utc DATETIME(6) NOT NULL,
    PRIMARY KEY (billing_period_id, fee_type_id, apartment_id),
    CONSTRAINT fk_readings_target FOREIGN KEY (billing_period_id, fee_type_id, apartment_id)
        REFERENCES billing_targets(billing_period_id, fee_type_id, apartment_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_readings_actor FOREIGN KEY (recorded_by) REFERENCES app_users(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT ck_readings_quantity CHECK (quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
