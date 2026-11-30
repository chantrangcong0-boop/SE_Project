-- Apply once to the selected database before starting the updated backend.
ALTER TABLE app_users
    ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN session_changed_at TIMESTAMP(6) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);

-- Existing demo accounts must have their passwords rotated before reactivation.
UPDATE app_users SET active = FALSE WHERE username IN ('demo_bql', 'demo_ketoan');
