<?php
require_once __DIR__ . '/config.php';
header('Content-Type: text/plain; charset=utf-8');

try {
    $db = getDB();
    // website Spalte
    $stmt = $db->query("SHOW COLUMNS FROM events LIKE 'website'");
    if ($stmt->rowCount() > 0) {
        echo "OK: Spalte 'website' existiert bereits.\n";
    } else {
        $db->exec("ALTER TABLE events ADD COLUMN website VARCHAR(500) DEFAULT '' AFTER price_in_cents");
        echo "OK: Spalte 'website' hinzugefügt.\n";
    }

    // image_position Spalte
    $stmt = $db->query("SHOW COLUMNS FROM events LIKE 'image_position'");
    if ($stmt->rowCount() > 0) {
        echo "OK: Spalte 'image_position' existiert bereits.\n";
    } else {
        $db->exec("ALTER TABLE events ADD COLUMN image_position VARCHAR(20) DEFAULT 'center' AFTER website");
        echo "OK: Spalte 'image_position' hinzugefügt.\n";
    }

    // flyer_pdf Spalte
    $stmt = $db->query("SHOW COLUMNS FROM events LIKE 'flyer_pdf'");
    if ($stmt->rowCount() > 0) {
        echo "OK: Spalte 'flyer_pdf' existiert bereits.\n";
    } else {
        $db->exec("ALTER TABLE events ADD COLUMN flyer_pdf VARCHAR(500) DEFAULT '' AFTER image_position");
        echo "OK: Spalte 'flyer_pdf' hinzugefügt.\n";
    }

    // blog_posts Tabelle
    $stmt = $db->query("SHOW TABLES LIKE 'blog_posts'");
    if ($stmt->rowCount() > 0) {
        echo "OK: Tabelle 'blog_posts' existiert bereits.\n";
    } else {
        $db->exec("
            CREATE TABLE blog_posts (
                id VARCHAR(255) PRIMARY KEY,
                title VARCHAR(500) NOT NULL,
                date VARCHAR(100) NOT NULL,
                excerpt VARCHAR(500) DEFAULT '',
                content TEXT,
                image VARCHAR(500) DEFAULT '',
                published TINYINT(1) DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        echo "OK: Tabelle 'blog_posts' angelegt.\n";
    }
} catch (Exception $e) {
    echo "Fehler: " . $e->getMessage();
}
