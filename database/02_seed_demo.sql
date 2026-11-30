-- Demo fixture. Load once on a fresh demo DB in batch mode without --force.
-- All rows are synthetic. Demo accounts are provisioned separately with runtime passwords.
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

COMMIT;
