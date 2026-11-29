<?php
/**
 * Einmaliges Skript: legt zwei weitere Blogartikel an (bzw. aktualisiert
 * sie, falls sie schon existieren — mehrfacher Aufruf ist ungefährlich).
 *
 * WICHTIG: Nach Gebrauch diese Datei vom Server löschen!
 */

require_once __DIR__ . '/config.php';
header('Content-Type: text/plain; charset=utf-8');

$today = date('d.m.Y');

$posts = [
    [
        'id' => 'die-geschichte-des-alten-krug',
        'title' => 'Die Geschichte des Alten Krug',
        'excerpt' => 'Vom Rasthof für Kutschen zum Hotel am See — die Geschichte des Alten Krug reicht über mehrere Jahrhunderte und drei Familiennamen zurück.',
        'image' => '/img/Alter_Krug_Kallinchen.jpg',
        'content' => <<<'EOT'
Der Alte Krug hat eine lange Geschichte — länger, als man dem gelben Gasthaus am Motzener See auf den ersten Blick ansieht. Die Ursprünge reichen weit zurück: Ursprünglich war hier eine kleine Raststätte für Kutschen und ihre Reisenden, aus der sich über die Generationen eine richtige Dorfgaststätte entwickelte. Mit der Zeit kam ein Saal für Feiern dazu, immer wieder wurde gebaut und erweitert.

Übernachtungsgäste gab es zum ersten Mal in der DDR-Zeit, als im Sommer zusätzliche Gästezimmer entstanden. Den Sprung zum richtigen Hotel brachte dann ein größerer Umbau im Jahr 1990: Aus ehemaligen Stallungen und dem Heuboden wurden die ersten Hotelzimmer.

Geführt wurde der Betrieb all die Jahre von derselben Familie — auch wenn sich der Nachname dabei mehrfach änderte. Über viele Generationen hieß die Familie Roden, später Schulz, und seit 2008 führt Familie Hinrichs den Alten Krug. Drei Namen, ein Haus, eine Familie, die bis heute für Gastfreundschaft am Motzener See steht.
EOT,
    ],
    [
        'id' => 'dinner-show-mit-uebernachtung-am-motzener-see',
        'title' => 'Dinner-Show mit Übernachtung am Motzener See',
        'excerpt' => 'Krimi-Dinner, Jazz-Dinner oder Zaubershow — und danach einfach die Treppe hoch statt nach Hause fahren. So wird der Abend zum ganzen Wochenende.',
        'image' => '/img/events/krimi-dinner/KrimiDinnerSaalDekoriertOhneMenschen.jpeg',
        'content' => <<<'EOT'
Ein spannender Abend beim Krimi-Dinner, mitreißende Musik beim Jazz-Dinner oder ein verblüffender Auftritt bei der Zaubershow — bei uns im Alten Krug ist das ganze Jahr über was los. Was viele unserer Gäste aber erst bei der Buchung entdecken: Sie müssen nach der Show nicht mehr nach Hause fahren.

Direkt über dem Restaurant warten unsere Gästezimmer, gemütlich eingerichtet und mit allem, was Sie für eine ruhige Nacht brauchen. Statt nach einem mehrgängigen Menü und ein, zwei Gläsern Wein noch durch die Dunkelheit zu fahren, gehen Sie einfach die Treppe hoch — und wachen am nächsten Morgen mit Frühstück und Seeblick wieder auf.

Für Paare wird so aus einem Dinner-Abend ein kleiner Kurzurlaub. Und wer von weiter her anreist, zum Beispiel aus Berlin, spart sich die Heimfahrt am späten Abend ganz.

Ein Dinner-Abend bei uns dauert in der Regel rund vier Stunden, das Menü ist im Ticketpreis enthalten, Getränke werden vor Ort separat berechnet. Welche Veranstaltungen als Nächstes anstehen, sehen Sie auf unserer Veranstaltungsseite. Am einfachsten ist es, uns direkt anzurufen oder zu schreiben, dann sprechen wir Termin und Zimmer gemeinsam ab.

Wir freuen uns, wenn aus Ihrem nächsten Dinner-Abend ein ganzes Wochenende am See wird.
EOT,
    ],
];

try {
    $db = getDB();
    $stmt = $db->prepare('
        INSERT INTO blog_posts (id, title, date, excerpt, content, image, published)
        VALUES (?, ?, ?, ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            excerpt = VALUES(excerpt),
            content = VALUES(content),
            image = VALUES(image),
            published = 1
    ');

    foreach ($posts as $post) {
        $stmt->execute([$post['id'], $post['title'], $today, $post['excerpt'], $post['content'], $post['image']]);
        echo "OK: Artikel '{$post['title']}' wurde angelegt/aktualisiert (mit Titelbild).\n";
        echo "Ansehen unter: " . SITE_URL . "/blog/{$post['id']}/\n\n";
    }

    // Titelbild für den schon vorhandenen ersten Artikel nachtragen
    $stmt = $db->prepare("UPDATE blog_posts SET image = ? WHERE id = 'was-man-rund-um-den-motzener-see-erleben-kann'");
    $stmt->execute(['/img/Motzen-scaled.jpg']);
    echo "OK: Titelbild für 'Was man rund um den Motzener See erleben kann' ergänzt.\n";

    echo "\nDiese Datei (seed-blog-batch-2.php) jetzt bitte vom Server löschen.\n";
} catch (Exception $e) {
    echo "Fehler: " . $e->getMessage();
}
