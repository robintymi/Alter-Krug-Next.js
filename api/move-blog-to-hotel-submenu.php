<?php
/**
 * Einmaliges Skript: verschiebt "Blog" aus der obersten Navigationsebene
 * in ein Untermenü von "Hotel" (wie "Online Buchen", "Gesundheit &
 * Wohlbefinden" etc.). Lässt alle anderen Einträge unverändert.
 *
 * Mehrfacher Aufruf ist ungefährlich.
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

    // Blog aus der obersten Ebene entfernen (falls vorhanden)
    $removed = false;
    foreach ($navItems as $index => $item) {
        if (($item['href'] ?? '') === '/blog' && empty($item['items'])) {
            array_splice($navItems, $index, 1);
            $removed = true;
            break;
        }
    }

    // Hotel-Eintrag finden
    $hotelIndex = null;
    foreach ($navItems as $index => $item) {
        if (($item['href'] ?? '') === '/hotel') {
            $hotelIndex = $index;
            break;
        }
    }

    if ($hotelIndex === null) {
        echo "Fehler: Kein Navigationseintrag mit href '/hotel' gefunden.\n";
        exit;
    }

    $hotelItems = $navItems[$hotelIndex]['items'] ?? [];

    $alreadyThere = false;
    foreach ($hotelItems as $item) {
        if (($item['href'] ?? '') === '/blog') {
            $alreadyThere = true;
            break;
        }
    }

    if (!$alreadyThere) {
        $hotelItems[] = ['label' => 'Blog', 'href' => '/blog'];
        $navItems[$hotelIndex]['items'] = $hotelItems;
    }

    $header['navItems'] = $navItems;

    $stmt = $db->prepare("UPDATE site_content SET data = ? WHERE `key` = 'header'");
    $stmt->execute([json_encode($header, JSON_UNESCAPED_UNICODE)]);

    echo "OK: 'Blog' ist jetzt Unterpunkt von 'Hotel'.\n";
    echo $removed ? "(aus der obersten Ebene entfernt)\n" : "(war in der obersten Ebene nicht mehr vorhanden)\n";
    echo $alreadyThere ? "(war als Hotel-Unterpunkt schon vorhanden)\n" : "(als Hotel-Unterpunkt neu hinzugefügt)\n";
    echo "\nDiese Datei (move-blog-to-hotel-submenu.php) jetzt bitte vom Server löschen.\n";
} catch (Exception $e) {
    echo "Fehler: " . $e->getMessage();
}
