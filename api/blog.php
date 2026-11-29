<?php
require_once __DIR__ . '/config.php';
corsHeaders();

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$db = getDB();

// --- GET /api/blog.php --- (public: nur veröffentlichte Artikel, neueste zuerst)
if ($method === 'GET' && !$id && empty($_GET['admin'])) {
    $stmt = $db->query("
        SELECT * FROM blog_posts
        WHERE published = 1
        ORDER BY STR_TO_DATE(date, '%d.%m.%Y') DESC
    ");
    jsonResponse($stmt->fetchAll());
}

// --- GET /api/blog.php?admin=1 --- (admin: alle Artikel inkl. Entwürfe)
if ($method === 'GET' && !$id && !empty($_GET['admin'])) {
    requireAuth();
    $stmt = $db->query("
        SELECT * FROM blog_posts
        ORDER BY STR_TO_DATE(date, '%d.%m.%Y') DESC
    ");
    jsonResponse($stmt->fetchAll());
}

// --- GET /api/blog.php?id=slug --- (public)
if ($method === 'GET' && $id) {
    $stmt = $db->prepare('SELECT * FROM blog_posts WHERE id = ?');
    $stmt->execute([$id]);
    $post = $stmt->fetch();
    if (!$post) jsonError('Artikel nicht gefunden.', 404);
    jsonResponse($post);
}

// --- POST /api/blog.php --- (admin: neuer Artikel)
if ($method === 'POST') {
    requireAuth();
    $body = getJsonBody();

    $postId = $body['id'] ?? '';
    $title = $body['title'] ?? '';
    $date = $body['date'] ?? '';

    if (!$postId || !$title || !$date) {
        jsonError('ID, Titel und Datum sind erforderlich.');
    }

    $stmt = $db->prepare('
        INSERT INTO blog_posts (id, title, date, excerpt, content, image, published)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        $postId,
        $title,
        $date,
        $body['excerpt'] ?? '',
        $body['content'] ?? '',
        $body['image'] ?? '',
        array_key_exists('published', $body) ? (!empty($body['published']) ? 1 : 0) : 1,
    ]);

    jsonResponse(['success' => true], 201);
}

// --- PUT /api/blog.php?id=slug --- (admin: Artikel aktualisieren)
if ($method === 'PUT' && $id) {
    requireAuth();
    $body = getJsonBody();

    $fields = [];
    $params = [];

    $mapping = [
        'title' => 'title',
        'date' => 'date',
        'excerpt' => 'excerpt',
        'content' => 'content',
        'image' => 'image',
        'published' => 'published',
    ];

    foreach ($mapping as $input => $column) {
        if (array_key_exists($input, $body)) {
            $fields[] = "`$column` = ?";
            $value = $body[$input];
            if ($column === 'published') $value = !empty($value) ? 1 : 0;
            $params[] = $value;
        }
    }

    if (empty($fields)) {
        jsonError('Keine Felder zum Aktualisieren.');
    }

    $params[] = $id;
    $sql = 'UPDATE blog_posts SET ' . implode(', ', $fields) . ' WHERE id = ?';
    $db->prepare($sql)->execute($params);

    jsonResponse(['success' => true]);
}

// --- DELETE /api/blog.php?id=slug --- (admin)
if ($method === 'DELETE' && $id) {
    requireAuth();
    $stmt = $db->prepare('DELETE FROM blog_posts WHERE id = ?');
    $stmt->execute([$id]);
    jsonResponse(['success' => true]);
}

jsonError('Unbekannte Anfrage.', 404);
