<?php
/**
 * Einmaliges Skript: fügt "Blog" zur Hauptnavigation hinzu (nach
 * "Veranstaltungen", vor "Anfahrt"). Ändert nichts an den bestehenden
 * Menüpunkten — liest die aktuelle Navigation, ergänzt nur den neuen
 * Eintrag, schreibt alles andere unverändert zurück.
 *
 * Mehrfacher Aufruf ist ungefährlich (fügt "Blog" kein zweites Mal hinzu,
 * falls schon vorhanden).
 *
 * WICHTIG: Nach Gebrauch diese Datei vom Server löschen!
 */

require_once __DIR__ . '/config.php';
header('Content-Type: text/plain; charset=utf-8');

try {
    $db = getDB();

    $stmt = $db->prepare("SELECT data FROM site_content WHERE `key` = 'header'");
    $stmt->execute();
    $row = $stmt->fetch();

    if (!$row) {
        echo "Fehler: Kein 'header'-Eintrag in site_content gefunden.\n";
        exit;
    }

    $header = json_decode($row['data'], true);
    $navItems = $header['navItems'] ?? [];

    // Schon vorhanden?
    foreach ($navItems as $item) {
        if (($item['href'] ?? '') === '/blog') {
            echo "OK: 'Blog' ist bereits in der Navigation vorhanden — nichts geändert.\n";
            exit;
        }
    }

    // Position nach "Veranstaltungen" (href = /events) finden, sonst ans Ende anhängen
    $insertAt = count($navItems);
    foreach ($navItems as $index => $item) {
        if (($item['href'] ?? '') === '/events') {
            $insertAt = $index + 1;
            break;
        }
    }

    array_splice($navItems, $insertAt, 0, [['label' => 'Blog', 'href' => '/blog']]);
    $header['navItems'] = $navItems;

    $stmt = $db->prepare("UPDATE site_content SET data = ? WHERE `key` = 'header'");
    $stmt->execute([json_encode($header, JSON_UNESCAPED_UNICODE)]);

    echo "OK: 'Blog' wurde zur Hauptnavigation hinzugefügt (Position " . ($insertAt + 1) . " von " . count($navItems) . ").\n";
    echo "\nDiese Datei (add-blog-to-nav.php) jetzt bitte vom Server löschen.\n";
} catch (Exception $e) {
    echo "Fehler: " . $e->getMessage();
}
