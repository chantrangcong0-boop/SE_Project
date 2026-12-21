-- Only for an isolated demo DB after seed 02 and migrations 10 and 12.
-- Includes the base and optional 04 apartment codes. Existing apartments,
-- residents, and issued balances are preserved when a code already exists.
CREATE TEMPORARY TABLE ht3_demo_apartments (
    code VARCHAR(32) COLLATE utf8mb4_0900_as_ci NOT NULL PRIMARY KEY,
    area_m2 DECIMAL(8,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO ht3_demo_apartments (code, area_m2) VALUES
    ('A101', 70.00), ('A102', 62.50), ('A103', 55.00), ('A104', 68.50),
    ('A105', 48.00), ('A106', 82.00), ('A107', 94.50), ('A108', 72.00),
    ('A109', 59.75), ('A110', 79.00), ('B201', 82.00), ('B202', 64.00),
    ('B203', 76.50), ('B204', 91.00), ('B205', 52.00), ('B206', 87.75),
    ('B207', 92.00), ('B208', 67.50), ('B209', 73.25), ('B210', 85.00);

START TRANSACTION;

INSERT INTO apartments (code, area_m2)
SELECT fixture.code, fixture.area_m2
FROM ht3_demo_apartments fixture
LEFT JOIN apartments a ON a.code = fixture.code
WHERE a.id IS NULL
ORDER BY fixture.code;

INSERT INTO residents (apartment_id, full_name, is_head)
SELECT a.id, CONCAT('Cư dân mẫu ', a.code, '-01'), TRUE
FROM ht3_demo_apartments fixture
JOIN apartments a ON a.code = fixture.code
LEFT JOIN residents r ON r.apartment_id = a.id
WHERE r.id IS NULL
ORDER BY fixture.code;

UPDATE residents r
JOIN (
    SELECT MIN(candidate.id) AS head_id
    FROM ht3_demo_apartments fixture
    JOIN apartments a ON a.code = fixture.code
    JOIN residents candidate ON candidate.apartment_id = a.id AND candidate.status = 'ACTIVE'
    WHERE NOT EXISTS (
        SELECT 1 FROM resident_events e
        WHERE e.apartment_id = candidate.apartment_id AND e.event_type IN ('HEAD_REMOVED', 'MOVED_OUT')
    )
    GROUP BY a.id
    HAVING SUM(candidate.is_head = TRUE) = 0
) available_head ON available_head.head_id = r.id
SET r.is_head = TRUE;

COMMIT;

DROP TEMPORARY TABLE ht3_demo_apartments;
