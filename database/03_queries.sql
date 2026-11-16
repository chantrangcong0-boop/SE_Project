-- Execute on an unmodified demo seed to compare against the expected results.
-- For app code, bind parameters using JPA/JDBC; never concatenate request data.
USE an_cu_sprint1;

-- QRY-01 / US-04: findAllByOrderByCodeAscIdAsc()
SELECT id, code, area_m2 AS areaM2
FROM apartments
ORDER BY code, id;

-- QRY-02 / US-05: findByCode(normalizedCode). Java strips outer whitespace.
SET @search_code = TRIM('  a101  ');
SELECT id, code, area_m2 AS areaM2
FROM apartments
WHERE code = CONVERT(@search_code USING utf8mb4) COLLATE utf8mb4_0900_as_ci;

-- A10 and Z999 each return 0 rows. Collation matching is exact, case-insensitive.
SELECT id, code, area_m2 AS areaM2
FROM apartments
WHERE code IN ('A10', 'Z999');

-- QRY-03 / US-06: findById(apartmentId); absent -> APARTMENT_NOT_FOUND.
SET @apartment_id = 101;
SELECT id, code, area_m2 AS areaM2
FROM apartments
WHERE id = @apartment_id;

-- QRY-04 / US-09: single lookup for parent + child rows.
-- Choose this LEFT JOIN or check the parent first and query its children.
-- 101 -> 1001/1002; 102 -> one row with NULL resident columns;
-- 103 -> 1003; 999 -> no rows. Apply the same query with one real bound ID.
WITH wanted AS (
    SELECT 101 AS requested_id
    UNION ALL SELECT 102
    UNION ALL SELECT 103
    UNION ALL SELECT 999
)
SELECT w.requested_id, a.id AS apartmentId, r.id AS residentId, r.full_name AS fullName
FROM wanted AS w
LEFT JOIN apartments AS a ON a.id = w.requested_id
LEFT JOIN residents AS r ON r.apartment_id = a.id
WHERE a.id IS NOT NULL
ORDER BY w.requested_id, r.id;

-- QRY-05 / US-01: verify seed users and roles with no password hashes in output.
SELECT u.id, u.username, r.code AS role, r.label
FROM app_users AS u
JOIN roles AS r ON r.code = u.role_code
ORDER BY u.id;

-- Example internal login lookup (bind :username in JPA; never put hash in a DTO):
-- SELECT id, username, password_hash, role_code FROM app_users WHERE username = :username;
