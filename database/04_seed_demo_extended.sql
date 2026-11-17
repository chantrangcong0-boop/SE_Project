-- Optional presentation data for an_cu_demo. Provision 01 and 02 with that DB name first.
-- Load once with the MySQL batch client. The Sprint 1 test fixture in 02 stays separate.
-- With the base seed this yields 15 apartments and 22 synthetic residents.
USE an_cu_demo;
START TRANSACTION;

INSERT INTO apartments (id, code, area_m2) VALUES
    (104, 'A103', 55.00),
    (105, 'A104', 68.50),
    (106, 'A105', 48.00),
    (107, 'A106', 82.00),
    (108, 'A107', 95.25),
    (109, 'A108', 72.00),
    (110, 'B202', 64.00),
    (111, 'B203', 76.50),
    (112, 'B204', 108.00),
    (113, 'B205', 52.00),
    (114, 'B206', 87.75),
    (115, 'B207', 92.00);

INSERT INTO residents (id, apartment_id, full_name) VALUES
    (1004, 104, 'Cư dân mẫu A103-01'),
    (1005, 104, 'Cư dân mẫu A103-02'),
    (1006, 105, 'Cư dân mẫu A104-01'),
    (1007, 107, 'Cư dân mẫu A106-01'),
    (1008, 107, 'Cư dân mẫu A106-02'),
    (1009, 107, 'Cư dân mẫu A106-03'),
    (1010, 108, 'Cư dân mẫu A107-01'),
    (1011, 108, 'Cư dân mẫu A107-02'),
    (1012, 109, 'Cư dân mẫu A108-01'),
    (1013, 110, 'Cư dân mẫu B202-01'),
    (1014, 110, 'Cư dân mẫu B202-02'),
    (1015, 111, 'Cư dân mẫu B203-01'),
    (1016, 112, 'Cư dân mẫu B204-01'),
    (1017, 112, 'Cư dân mẫu B204-02'),
    (1018, 112, 'Cư dân mẫu B204-03'),
    (1019, 114, 'Cư dân mẫu B206-01'),
    (1020, 114, 'Cư dân mẫu B206-02'),
    (1021, 115, 'Cư dân mẫu B207-01'),
    (1022, 115, 'Cư dân mẫu B207-02');

COMMIT;
