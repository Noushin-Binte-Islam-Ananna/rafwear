SET NAMES utf8mb4;
-- Migration 001: tables/defaults for the new admin features.
-- Safe to run more than once.  Run:  mysql -u root -p rafwear < database/migrations/001_theme_features.sql
USE rafwear;

-- Coupons (admin can create/toggle/delete). NOT yet applied at checkout (see TODO in backend/src/routes/orders.js).
CREATE TABLE IF NOT EXISTS coupons (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  percent TINYINT UNSIGNED NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_coupon_percent CHECK (percent BETWEEN 1 AND 100)
) ENGINE=InnoDB;

-- Secrets (payment gateway keys). NEVER returned by any API. Stored encrypted.
CREATE TABLE IF NOT EXISTS private_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Default contact details (editable later in Admin > Website Settings). INSERT IGNORE keeps anything you already changed.
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
 ('contact_phone','01914-547637'),
 ('contact_whatsapp','https://wa.me/8801914547637'),
 ('contact_email','ahmedrakib2024.1@gmail.com'),
 ('contact_messenger','https://m.me/RAFWEAR'),
 ('social_facebook','https://www.facebook.com/RAFWEAR');
