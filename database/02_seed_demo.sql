-- Demo fixture. Load once on a fresh demo DB in batch mode without --force.
-- All rows are synthetic. The password hashes match the README's local demo accounts.
USE an_cu_sprint1;
START TRANSACTION;

INSERT INTO apartments (id, code, area_m2) VALUES
    (101, 'A101', 70.00),
    (102, 'A102', 62.50),
    (103, 'B201', 82.00);

INSERT INTO residents (id, apartment_id, full_name) VALUES
    (1001, 101, 'Cư dân mẫu A101-01'),
    (1002, 101, 'Cư dân mẫu A101-02'),
    (1003, 103, 'Cư dân mẫu B201-01');

INSERT INTO roles (code, label) VALUES
    ('BQL', 'Ban quản lý'),
    ('ACCOUNTANT', 'Kế toán');

INSERT INTO app_users (id, username, password_hash, role_code) VALUES
    (1, 'demo_bql', '$2b$12$I41OmMnxlpGBTrjtN1ONbuEK504OgH96k/18uPX.Z/ZsoXQt2VpvW', 'BQL'),
    (2, 'demo_ketoan', '$2b$12$ZcZz3XdHJp.0xGl5PFs/XeDOjHoEGEtREZAmfeT/.AjPMytgy90yK', 'ACCOUNTANT');

COMMIT;
