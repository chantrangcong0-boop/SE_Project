-- Chỉ cho DB demo tách biệt, sau 11_seed_ht3_20_apartments.sql và 13_ht3_bluemoon_alter.sql.
-- Dữ liệu giả lập: tên, CCCD, biển số đều không thuộc người thật. Chạy lại không tạo bản trùng.

START TRANSACTION;

SET @ht3_actor = (SELECT MIN(id) FROM app_users WHERE role_code = 'BQL');
SET @ht3_accountant = (SELECT MIN(id) FROM app_users WHERE role_code = 'ACCOUNTANT');

-- Chỉ chọn hồ sơ trống do seed 02/04/11 tạo theo tên mẫu của từng căn.
-- Cư dân được thêm qua ứng dụng đã có sự kiện chuyển đến, kể cả khi bỏ trống CCCD.
CREATE TEMPORARY TABLE ht3_resident_fixtures (resident_id BIGINT NOT NULL PRIMARY KEY);
INSERT INTO ht3_resident_fixtures (resident_id)
SELECT r.id
FROM residents r JOIN apartments a ON a.id = r.apartment_id
WHERE @ht3_actor IS NOT NULL
  AND a.code REGEXP '^(A10[1-9]|A110|B20[1-9]|B210)$'
  AND CAST(r.full_name AS BINARY) IN (
      CAST(CONCAT('Cư dân mẫu ', a.code, '-01') AS BINARY),
      CAST(CONCAT('Cư dân mẫu ', a.code, '-02') AS BINARY),
      CAST(CONCAT('Cư dân mẫu ', a.code, '-03') AS BINARY))
  AND r.status = 'ACTIVE' AND r.id_number IS NULL AND r.phone IS NULL
  AND r.gender IS NULL AND r.date_of_birth IS NULL AND r.relationship IS NULL AND r.moved_in_on IS NULL
  AND NOT EXISTS (SELECT 1 FROM resident_events e WHERE e.resident_id = r.id);

UPDATE residents r JOIN ht3_resident_fixtures f ON f.resident_id = r.id
SET r.gender = IF(MOD(r.id, 2) = 0, 'FEMALE', 'MALE'),
    r.date_of_birth = DATE_SUB('1990-06-15', INTERVAL MOD(r.id * 7, 40) YEAR),
    r.id_number = CONCAT('000000', LPAD(r.id, 6, '0')),
    r.relationship = IF(r.is_head, 'Chủ hộ', 'Thành viên'),
    r.moved_in_on = '2023-01-01';

-- Lịch sử chuyển đến cho đúng các hồ sơ vừa được bổ sung từ seed.
INSERT INTO resident_events (resident_id, apartment_id, event_type, occurred_on, detail, actor_id, recorded_at_utc)
SELECT r.id, r.apartment_id, 'MOVED_IN', COALESCE(r.moved_in_on, '2023-01-01'), 'Dữ liệu mẫu', @ht3_actor, UTC_TIMESTAMP(6)
FROM residents r JOIN ht3_resident_fixtures f ON f.resident_id = r.id
WHERE @ht3_actor IS NOT NULL;

-- Một trường hợp tạm vắng (A102) để minh họa.
INSERT INTO resident_registrations (resident_id, kind, starts_on, ends_on, address, reason, created_by, created_at_utc)
SELECT r.id, 'TEMP_ABSENCE', '2026-11-01', '2027-02-28', 'TP. Hồ Chí Minh', 'Công tác dài ngày', @ht3_actor, UTC_TIMESTAMP(6)
FROM residents r JOIN apartments a ON a.id = r.apartment_id
JOIN ht3_resident_fixtures f ON f.resident_id = r.id
WHERE a.code = 'A102' AND r.status = 'ACTIVE' AND @ht3_actor IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM resident_registrations x WHERE x.resident_id = r.id)
ORDER BY r.id LIMIT 1;

-- Ghi lịch sử cho khai báo mẫu mới hoặc do lượt seed cũ tạo mà còn thiếu sự kiện.
INSERT INTO resident_events (resident_id, apartment_id, event_type, occurred_on, detail, actor_id, recorded_at_utc)
SELECT r.id, r.apartment_id, g.kind, g.starts_on, g.reason, g.created_by, g.created_at_utc
FROM resident_registrations g
JOIN residents r ON r.id = g.resident_id
JOIN apartments a ON a.id = r.apartment_id
WHERE a.code = 'A102' AND g.kind = 'TEMP_ABSENCE'
  AND g.starts_on = '2026-11-01'
  AND g.address = 'TP. Hồ Chí Minh' AND g.reason = 'Công tác dài ngày'
  AND EXISTS (
      SELECT 1 FROM resident_events e
      WHERE e.resident_id = r.id AND e.event_type = 'MOVED_IN' AND e.detail = 'Dữ liệu mẫu'
  )
  AND NOT EXISTS (
      SELECT 1 FROM resident_events e
      WHERE e.resident_id = r.id AND e.event_type = g.kind
        AND e.occurred_on = g.starts_on AND e.detail = g.reason AND e.actor_id = g.created_by
  );

DROP TEMPORARY TABLE ht3_resident_fixtures;

-- Phương tiện: căn tầng 1 có một xe máy, căn chẵn tòa B có thêm ô tô.
INSERT INTO vehicles (apartment_id, vehicle_type, plate_number, description, status, registered_on, created_by)
SELECT a.id, 'MOTORBIKE', CONCAT('29X1-', LPAD(a.id, 5, '0')), 'Xe máy mẫu', 'ACTIVE', '2026-01-01', @ht3_actor
FROM apartments a
WHERE @ht3_actor IS NOT NULL AND a.code IN ('A101','A102','A103','A104','A105','A106','A107','A108','A109','A110')
  AND NOT EXISTS (SELECT 1 FROM vehicles v WHERE v.apartment_id = a.id AND v.vehicle_type = 'MOTORBIKE');

INSERT INTO vehicles (apartment_id, vehicle_type, plate_number, description, status, registered_on, created_by)
SELECT a.id, 'CAR', CONCAT('30K-', LPAD(a.id, 5, '0')), 'Ô tô mẫu', 'ACTIVE', '2026-01-01', @ht3_actor
FROM apartments a
WHERE @ht3_actor IS NOT NULL AND a.code IN ('B202','B204','B206','B208','B210')
  AND NOT EXISTS (SELECT 1 FROM vehicles v WHERE v.apartment_id = a.id AND v.vehicle_type = 'CAR');

-- Loại phí mới: gửi xe máy, gửi ô tô (theo số xe), điện và nước (thu hộ theo chỉ số).
INSERT INTO fee_types (code, name, calculation_method, active)
SELECT fixture.code, fixture.name, fixture.method, TRUE
FROM (
    SELECT 'GUI-XE-MAY' AS code, 'Phí gửi xe máy' AS name, 'per_motor' AS method
    UNION ALL SELECT 'GUI-OTO', 'Phí gửi ô tô', 'per_car'
    UNION ALL SELECT 'DIEN', 'Tiền điện (thu hộ)', 'per_unit'
    UNION ALL SELECT 'NUOC', 'Tiền nước (thu hộ)', 'per_unit'
) fixture
LEFT JOIN fee_types f ON f.code = fixture.code
WHERE f.id IS NULL;

INSERT INTO fee_rates (fee_type_id, unit_price_vnd, effective_from)
SELECT f.id, fixture.price, '2026-01-01'
FROM (
    SELECT 'GUI-XE-MAY' AS code, 70000 AS price
    UNION ALL SELECT 'GUI-OTO', 1200000
    UNION ALL SELECT 'DIEN', 3500
    UNION ALL SELECT 'NUOC', 15000
) fixture
JOIN fee_types f ON f.code = fixture.code
WHERE NOT EXISTS (SELECT 1 FROM fee_rates r WHERE r.fee_type_id = f.id);

-- Đợt đóng góp tự nguyện mẫu và vài lần đóng góp.
INSERT INTO donation_campaigns (code, name, description, starts_on, status, created_by, created_at_utc)
SELECT 'QUY-TU-THIEN-2026', 'Quỹ từ thiện cuối năm 2026', 'Ủng hộ các gia đình khó khăn trong khu vực.',
       '2026-11-01', 'OPEN', @ht3_actor, UTC_TIMESTAMP(6)
WHERE @ht3_actor IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM donation_campaigns WHERE code = 'QUY-TU-THIEN-2026');

INSERT INTO donations (campaign_id, apartment_id, amount_vnd, payment_method, contributor_name,
                       client_request_id, recorded_at_utc, recorded_by)
SELECT c.id, a.id, fixture.amount, fixture.method, NULL, CONCAT('seed-', a.code), UTC_TIMESTAMP(6), @ht3_accountant
FROM (
    SELECT 'A101' AS code, 200000 AS amount, 'CASH' AS method
    UNION ALL SELECT 'A103', 500000, 'TRANSFER'
    UNION ALL SELECT 'B202', 300000, 'CASH'
) fixture
JOIN apartments a ON a.code = fixture.code
JOIN donation_campaigns c ON c.code = 'QUY-TU-THIEN-2026'
WHERE @ht3_accountant IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM donations d WHERE d.campaign_id = c.id AND d.apartment_id = a.id);

COMMIT;
