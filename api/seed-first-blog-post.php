<?php
/**
 * Einmaliges Skript: legt den ersten Blogartikel an (bzw. aktualisiert ihn,
 * falls er schon existiert — mehrfacher Aufruf ist also ungefährlich).
 *
 * WICHTIG: Nach Gebrauch diese Datei vom Server löschen!
 */

require_once __DIR__ . '/config.php';
header('Content-Type: text/plain; charset=utf-8');

$id = 'was-man-rund-um-den-motzener-see-erleben-kann';
$title = 'Was man rund um den Motzener See erleben kann';
$date = date('d.m.Y');
$excerpt = 'Vom Strandbad direkt nebenan bis zum Geheimtipp Wünsdorf: Ausflugsideen für Familien, Paare und alle, die den Motzener See in Ruhe entdecken möchten.';
$content = <<<'EOT'
Wer bei uns zu Gast ist, muss für Abwechslung nicht weit fahren. Das Strandbad Kallinchen liegt nur einen kurzen Spaziergang entfernt: bewachter Badebereich, Wasserrutsche, Strandgaststätte, dazu Ruder- und Tretboote, SUP und Fahrräder zum Leihen. Wer lieber angelt, findet im Motzener See Zander, Hecht und Karpfen — Angelkarten gibt's direkt am Strand. Aktuelle Preise und Zeiten erfragen Sie am besten kurz bei uns an der Rezeption.

Für Geschichtsinteressierte lohnt sich ein Abstecher nach Wünsdorf, zehn Autominuten entfernt und selbst für Kallinchen noch ein Geheimtipp: Jahrzehntelang war der Ort als "die verbotene Stadt" abgeriegelt, erst deutsches Armeeoberkommando, dann bis 1994 sowjetisches Hauptquartier. Garnisonsmuseum und Bunkeranlagen erzählen diese ungewöhnliche Geschichte bis heute.

Wer es aktiver mag, findet rund um Zossen flache, familienfreundliche Radwege bis hin zum großen Fläming-Skate-Netz. Für einen Tagesausflug bieten sich außerdem das Schloss des "Soldatenkönigs" in Königs Wusterhausen oder, etwas weiter, Tropical Islands an.

Und egal, wie der Tag verlief: Bei uns wartet danach ein Tisch im Restaurant und ein gemütliches Zimmer. Wir freuen uns auf Sie — mit der Familie, zu zweit oder einfach auf der Suche nach Ruhe und Natur.
EOT;

try {
    $db = getDB();
    $stmt = $db->prepare('
        INSERT INTO blog_posts (id, title, date, excerpt, content, image, published)
        VALUES (?, ?, ?, ?, ?, \'\', 1)
        ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            date = VALUES(date),
            excerpt = VALUES(excerpt),
            content = VALUES(content),
            published = 1
    ');
    $stmt->execute([$id, $title, $date, $excerpt, $content]);

    echo "OK: Artikel '$title' wurde angelegt/aktualisiert.\n";
    echo "Ansehen unter: " . SITE_URL . "/blog/$id/\n";
    echo "\nDiese Datei (seed-first-blog-post.php) jetzt bitte vom Server löschen.\n";
} catch (Exception $e) {
    echo "Fehler: " . $e->getMessage();
}
