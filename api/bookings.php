<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/invoice.php';
corsHeaders();

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();
ensureInvoiceSchema($db);


// --- GET /api/bookings.php?action=invoice&id=X&type=invoice|storno --- (admin: PDF-Download)
if ($method === 'GET' && ($_GET['action'] ?? '') === 'invoice') {
    requireAuth();
    $stmt = $db->prepare('SELECT * FROM invoices WHERE booking_id = ? AND type = ?');
    $stmt->execute([$_GET['id'] ?? '', ($_GET['type'] ?? 'invoice') === 'storno' ? 'storno' : 'invoice']);
    $invoice = $stmt->fetch();
    if (!$invoice) jsonError('Rechnung nicht gefunden.', 404);
    $path = invoiceStorageDir() . '/' . $invoice['pdf_filename'];
    if (!file_exists($path)) jsonError('Rechnungsdatei fehlt.', 404);
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="' . $invoice['pdf_filename'] . '"');
    header('Content-Length: ' . filesize($path));
    readfile($path);
    exit;
}

// --- GET /api/bookings.php?action=invoice_zip&month=YYYY-MM --- (admin: Monats-ZIP Steuerbüro)
if ($method === 'GET' && ($_GET['action'] ?? '') === 'invoice_zip') {
    requireAuth();
    $month = $_GET['month'] ?? date('Y-m');
    if (!preg_match('/^\d{4}-\d{2}$/', $month)) jsonError('Monat als YYYY-MM angeben.');
    $stmt = $db->prepare("SELECT * FROM invoices WHERE DATE_FORMAT(created_at, '%Y-%m') = ? ORDER BY invoice_number");
    $stmt->execute([$month]);
    $invoices = $stmt->fetchAll();
    if (!$invoices) jsonError('Keine Rechnungen in diesem Monat.', 404);
    if (!class_exists('ZipArchive')) jsonError('ZipArchive auf dem Server nicht verfügbar.', 500);
    $zipPath = tempnam(sys_get_temp_dir(), 'rechnungen-') . '.zip';
    $zip = new ZipArchive();
    $zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);
    foreach ($invoices as $invoice) {
        $path = invoiceStorageDir() . '/' . $invoice['pdf_filename'];
        if (file_exists($path)) $zip->addFile($path, $invoice['pdf_filename']);
    }
    $zip->close();
    header('Content-Type: application/zip');
    header('Content-Disposition: attachment; filename="rechnungen-' . $month . '.zip"');
    header('Content-Length: ' . filesize($zipPath));
    readfile($zipPath);
    unlink($zipPath);
    exit;
}

// --- GET /api/bookings.php --- (admin: alle Buchungen)
if ($method === 'GET' && !isset($_GET['event_id'])) {
    requireAuth();
    $stmt = $db->query("SELECT b.*, (SELECT invoice_number FROM invoices i WHERE i.booking_id = b.id AND i.type = 'storno') AS storno_invoice_number FROM bookings b ORDER BY b.created_at DESC");
    jsonResponse($stmt->fetchAll());
}

// --- GET /api/bookings.php?event_id=X --- (admin: Buchungen für Event)
if ($method === 'GET' && isset($_GET['event_id'])) {
    requireAuth();
    $stmt = $db->prepare('SELECT * FROM bookings WHERE event_id = ? ORDER BY created_at DESC');
    $stmt->execute([$_GET['event_id']]);
    jsonResponse($stmt->fetchAll());
}

// --- PUT /api/bookings.php?id=X&action=cancel --- (admin: Buchung stornieren)
if ($method === 'PUT') {
    requireAuth();
    $id = $_GET['id'] ?? '';
    $action = $_GET['action'] ?? '';

    if (!$id || $action !== 'cancel') {
        jsonError('Buchungs-ID und action=cancel erforderlich.');
    }

    $stmt = $db->prepare('SELECT * FROM bookings WHERE id = ?');
    $stmt->execute([$id]);
    $booking = $stmt->fetch();
    if (!$booking) jsonError('Buchung nicht gefunden.', 404);
    $stmt = $db->prepare('UPDATE bookings SET status = ? WHERE id = ?');
    $stmt->execute(['cancelled', $id]);
    $stornoNumber = null;
    if (!empty($booking['invoice_number'])) {
        $storno = createInvoiceForBooking($db, $booking, 'storno');
        $stornoNumber = $storno['invoice_number'];
        if (empty($storno['already_existed']) || empty($storno['email_sent_at'])) {
            sendBookingMail(
                $booking['customer_email'],
                "Stornorechnung: {$booking['event_title']}",
                "<h2>Stornorechnung</h2><p>Hallo {$booking['customer_name']},</p>"
                . "<p>Ihre Buchung für {$booking['event_title']} am {$booking['event_date']} wurde storniert. "
                . "Die Stornorechnung {$stornoNumber} finden Sie als PDF im Anhang.</p>"
                . "<p>Ihr Team vom Alter Krug</p>",
                [['filename' => $storno['pdf_filename'],
                  'content' => base64_encode(file_get_contents($storno['pdf_path']))]],
                [invoiceConfig('INVOICE_BCC_EMAIL', 'info@alter-krug-kallinchen.de')]
            );
            markInvoiceEmailSent($db, $stornoNumber);
        }
    }
    jsonResponse(['success' => true, 'storno_invoice_number' => $stornoNumber]);
}

jsonError('Unbekannte Anfrage.', 404);

function sendBookingMail(string $to, string $subject, string $html, array $attachments = [], array $bcc = []): void {
    $ch = curl_init('https://api.resend.com/emails');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . RESEND_API_KEY,
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'from' => 'Alter Krug <' . FROM_EMAIL . '>',
            'to' => [$to],
            'bcc' => $bcc,
            'subject' => $subject,
            'html' => $html,
            'attachments' => $attachments,
        ]),
    ]);
    curl_exec($ch);
    curl_close($ch);
}
