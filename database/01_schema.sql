-- MySQL 8.0.16+ (CHECK enforced); tested on MySQL 8.4.
-- An Cư / Sprint 1 T4. Provisioning on a fresh local demo instance.
CREATE DATABASE IF NOT EXISTS an_cu_sprint1
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci;
USE an_cu_sprint1;

CREATE TABLE IF NOT EXISTS apartments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(32) COLLATE utf8mb4_0900_as_ci NOT NULL,
    area_m2 DECIMAL(8,2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_apartments_code UNIQUE (code),
    CONSTRAINT ck_apartments_code CHECK (
        CHAR_LENGTH(TRIM(code)) > 0 AND code = TRIM(code)
    ),
    CONSTRAINT ck_apartments_area CHECK (area_m2 > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;

CREATE TABLE IF NOT EXISTS residents (
    id BIGINT NOT NULL AUTO_INCREMENT,
    apartment_id BIGINT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    PRIMARY KEY (id),
    KEY ix_residents_apartment_id (apartment_id, id),
    CONSTRAINT ck_residents_full_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0),
    CONSTRAINT fk_residents_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;

CREATE TABLE IF NOT EXISTS roles (
    code VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    label VARCHAR(40) NOT NULL,
    PRIMARY KEY (code),
    CONSTRAINT ck_roles_code CHECK (code IN ('BQL', 'ACCOUNTANT'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;

CREATE TABLE IF NOT EXISTS app_users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    username VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    password_hash VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    role_code VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_app_users_username UNIQUE (username),
    KEY ix_app_users_role_code (role_code),
    CONSTRAINT ck_app_users_username CHECK (
        CHAR_LENGTH(TRIM(username)) > 0
        AND CHAR_LENGTH(username) = CHAR_LENGTH(TRIM(username))
    ),
    CONSTRAINT ck_app_users_password_hash CHECK (CHAR_LENGTH(TRIM(password_hash)) > 0),
    CONSTRAINT fk_app_users_role FOREIGN KEY (role_code) REFERENCES roles(code)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;
