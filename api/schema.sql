-- ============================================================
-- Alter Krug Web — MySQL Schema
-- DB: usr_ud05_370_10 auf sql2.udmedia.de
-- In phpMyAdmin → SQL-Tab → dieses Script einfügen → Ausführen
-- ============================================================

CREATE TABLE IF NOT EXISTS events (
    id VARCHAR(255) PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    date VARCHAR(100) NOT NULL,
    time VARCHAR(100) DEFAULT '',
    price VARCHAR(100) DEFAULT '',
    description TEXT,
    image VARCHAR(500) DEFAULT '',
    gallery_image VARCHAR(500) DEFAULT '',
    recurring TINYINT(1) DEFAULT 0,
    max_seats INT DEFAULT NULL,
    price_in_cents INT DEFAULT NULL,
    sort_order INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
    id CHAR(36) PRIMARY KEY,
    event_id VARCHAR(255) NOT NULL,
    event_title VARCHAR(500) NOT NULL,
    event_date VARCHAR(100) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) DEFAULT NULL,
    seats INT NOT NULL,
    total_price_cents INT NOT NULL,
    stripe_session_id VARCHAR(255) UNIQUE DEFAULT NULL,
    status ENUM('pending','confirmed','cancelled') NOT NULL DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_event_id (event_id),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_content (
    `key` VARCHAR(100) PRIMARY KEY,
    data JSON NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_sessions (
    token VARCHAR(64) PRIMARY KEY,
    user_id INT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_expires (expires_at),
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rechnungen (Migration läuft idempotent über api/invoice.php ensureInvoiceSchema)
-- events: vat_mode, vat_food_share_percent; bookings: vat_mode, vat_food_share_percent, invoice_number
CREATE TABLE IF NOT EXISTS invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id CHAR(36) NOT NULL,
    invoice_number VARCHAR(30) NOT NULL UNIQUE,
    type ENUM('invoice','storno') NOT NULL DEFAULT 'invoice',
    reference_invoice_number VARCHAR(30) DEFAULT NULL,
    total_price_cents INT NOT NULL,
    vat_mode VARCHAR(20) NOT NULL DEFAULT '19',
    vat_food_share_percent INT NOT NULL DEFAULT 50,
    pdf_filename VARCHAR(120) NOT NULL,
    email_sent_at DATETIME DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_booking_type (booking_id, type),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS invoice_counter (
    year INT PRIMARY KEY,
    last_number INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
