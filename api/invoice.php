<?php
// Rechnungen für Event-Tickets: Schema, Nummernvergabe, PDF, Versand-Helfer.
// Firmendaten/Steuernummer kommen aus api/config.php (server-only), z.B.:
//   define('INVOICE_COMPANY_NAME', 'Hotel & Restaurant Alter Krug Kallinchen');
//   define('INVOICE_OWNER', 'Inh. Marco Hinrichs');
//   define('INVOICE_ADDRESS', "Hauptstraße 15\n15806 Zossen OT Kallinchen");
//   define('INVOICE_TAX_NUMBER', '');   // TODO Robin: Steuernummer eintragen
//   define('INVOICE_VAT_ID', '');       // TODO Robin: USt-IdNr. eintragen

function invoiceConfig(string $key, string $default = ''): string {
    return defined($key) ? (string) constant($key) : $default;
}

function ensureInvoiceSchema(PDO $db): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $addColumn = function (string $table, string $column, string $definition) use ($db) {
        $stmt = $db->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$table, $column]);
        if ((int) $stmt->fetchColumn() === 0) {
            $db->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
        }
    };
    // MwSt-Einstellung pro Event, vom Admin im Event-Formular gewählt
    $addColumn('events', 'vat_mode', "VARCHAR(20) NOT NULL DEFAULT '19'");
    $addColumn('events', 'vat_food_share_percent', 'INT NOT NULL DEFAULT 50');
    // Snapshot auf der Buchung, damit spätere Event-Änderungen Rechnungen nicht verfälschen
    $addColumn('bookings', 'vat_mode', "VARCHAR(20) NOT NULL DEFAULT '19'");
    $addColumn('bookings', 'vat_food_share_percent', 'INT NOT NULL DEFAULT 50');
    $addColumn('bookings', 'invoice_number', 'VARCHAR(30) DEFAULT NULL');

    $db->exec("CREATE TABLE IF NOT EXISTS invoices (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $db->exec("CREATE TABLE IF NOT EXISTS invoice_counter (
        year INT PRIMARY KEY,
        last_number INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function invoiceStorageDir(): string {
    $dir = __DIR__ . '/invoices-data';
    if (!is_dir($dir)) {
        mkdir($dir, 0770, true);
    }
    // PDFs nie öffentlich abrufbar, Download nur über bookings.php mit Admin-Auth
    if (!file_exists($dir . '/.htaccess')) {
        file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
    }
    if (!file_exists($dir . '/index.html')) {
        file_put_contents($dir . '/index.html', '');
    }
    return $dir;
}

function invoiceVatLines(int $totalCents, string $vatMode, int $foodSharePercent): array {
    // Gibt Zeilen [label, rate, gross_cents, net_cents, vat_cents] zurück. Beträge brutto.
    $split = function (int $gross, int $rate, string $label) {
        $net = $rate > 0 ? (int) round($gross * 100 / (100 + $rate)) : $gross;
        return ['label' => $label, 'rate' => $rate, 'gross' => $gross, 'net' => $net, 'vat' => $gross - $net];
    };
    switch ($vatMode) {
        case '7':
            return [$split($totalCents, 7, 'Veranstaltung inkl. Verpflegung')];
        case '0':
            return [$split($totalCents, 0, 'Veranstaltung (ohne MwSt.)')];
        case 'mixed':
            $share = max(0, min(100, $foodSharePercent));
            $food = (int) round($totalCents * $share / 100);
            return [
                $split($food, 7, 'Verpflegung / Menü-Anteil'),
                $split($totalCents - $food, 19, 'Ticket / Veranstaltungs-Anteil'),
            ];
        default: // '19'
            return [$split($totalCents, 19, 'Ticket / Veranstaltung')];
    }
}

function invoiceFormatCents(int $cents): string {
    return number_format($cents / 100, 2, ',', '.') . ' EUR';
}

function invoicePdfEscape(string $text): string {
    $text = function_exists('mb_convert_encoding')
        ? mb_convert_encoding($text, 'Windows-1252', 'UTF-8')
        : $text;
    return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $text);
}

// Einfache PDF-Erzeugung ohne Zusatz-Library (Helvetica, A4)
function invoiceBuildPdf(array $booking, array $invoice): string {
    $isStorno = $invoice['type'] === 'storno';
    $total = (int) $invoice['total_price_cents'];
    $lines = invoiceVatLines($total, $invoice['vat_mode'], (int) $invoice['vat_food_share_percent']);
    $date = date('d.m.Y', strtotime($invoice['created_at'] ?? 'now'));

    $company = invoiceConfig('INVOICE_COMPANY_NAME', 'Hotel & Restaurant Alter Krug Kallinchen');
    $owner = invoiceConfig('INVOICE_OWNER', 'Inh. Marco Hinrichs');
    $address = invoiceConfig('INVOICE_ADDRESS', "Hauptstraße 15\n15806 Zossen OT Kallinchen");
    $taxNumber = invoiceConfig('INVOICE_TAX_NUMBER', '');
    $vatId = invoiceConfig('INVOICE_VAT_ID', '');

    $rows = []; // [x, y, size, bold, text]
    $y = 800;
    $add = function (string $text, int $size = 11, bool $bold = false, int $x = 56, int $dy = 16) use (&$rows, &$y) {
        $rows[] = [$x, $y, $size, $bold, $text];
        $y -= $dy;
    };
    $add($company, 16, true, 56, 20);
    $add($owner, 11, false, 56, 15);
    foreach (explode("\n", $address) as $line) $add(trim($line), 11, false, 56, 15);
    if ($taxNumber !== '') $add('Steuernummer: ' . $taxNumber, 11, false, 56, 15);
    if ($vatId !== '') $add('USt-IdNr.: ' . $vatId, 11, false, 56, 15);
    if ($taxNumber === '' && $vatId === '') $add('Steuernummer/USt-IdNr.: wird nachgetragen', 11, false, 56, 15);
    $y -= 18;
    $add($isStorno ? 'Stornorechnung' : 'Rechnung', 20, true, 56, 28);
    $add(($isStorno ? 'Stornorechnungsnummer: ' : 'Rechnungsnummer: ') . $invoice['invoice_number']);
    if ($isStorno && !empty($invoice['reference_invoice_number'])) {
        $add('Bezug: Rechnung ' . $invoice['reference_invoice_number']);
    }
    $add('Rechnungsdatum: ' . $date);
    $add('Leistungsdatum: ' . $booking['event_date']);
    $y -= 10;
    $add('Rechnungsempfänger:', 11, true);
    $add($booking['customer_name']);
    $add($booking['customer_email']);
    $y -= 14;
    $add('Leistung', 11, true, 56, 18);
    $add($booking['event_title'] . ' am ' . $booking['event_date'] . ', ' . $booking['seats'] . ' Platz/Plätze', 11, false, 56, 22);
    foreach ($lines as $line) {
        $add($line['label'] . ' (' . $line['rate'] . ' % MwSt.)', 11, false, 56, 15);
        $add('Netto ' . invoiceFormatCents($line['net']) . '   MwSt. ' . invoiceFormatCents($line['vat'])
            . '   Brutto ' . invoiceFormatCents($line['gross']), 11, false, 72, 20);
    }
    $y -= 6;
    $add('Gesamtbetrag: ' . invoiceFormatCents($total), 13, true, 56, 24);
    $add('Betrag wurde bereits per Online-Zahlung (Stripe) beglichen.', 11, false, 56, 16);
    if ($isStorno) $add('Diese Stornorechnung hebt die oben genannte Rechnung auf.', 11, false, 56, 16);
    $y -= 20;
    $add('Vielen Dank für Ihre Buchung.', 11, false, 56, 15);
    $add('Ihr Team vom Alter Krug', 11, false, 56, 15);

    $content = '';
    foreach ($rows as [$x, $ry, $size, $bold, $text]) {
        $font = $bold ? 'F2' : 'F1';
        $content .= "BT /$font $size Tf $x $ry Td (" . invoicePdfEscape($text) . ") Tj ET\n";
    }

    $objects = [];
    $objects[] = '<< /Type /Catalog /Pages 2 0 R >>';
    $objects[] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    $objects[] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] '
        . '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>';
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    $objects[] = '<< /Length ' . strlen($content) . " >>\nstream\n" . $content . 'endstream';

    $pdf = "%PDF-1.4\n";
    $offsets = [];
    foreach ($objects as $i => $object) {
        $offsets[] = strlen($pdf);
        $pdf .= ($i + 1) . " 0 obj\n" . $object . "\nendobj\n";
    }
    $xref = strlen($pdf);
    $pdf .= 'xref' . "\n0 " . (count($objects) + 1) . "\n0000000000 65535 f \n";
    foreach ($offsets as $offset) {
        $pdf .= sprintf("%010d 00000 n \n", $offset);
    }
    $pdf .= 'trailer << /Size ' . (count($objects) + 1) . ' /Root 1 0 R >>' . "\nstartxref\n" . $xref . "\n%%EOF";
    return $pdf;
}

// Rechnung (oder Storno) anlegen, idempotent pro Buchung+Typ. Gibt Invoice-Row + pdf_path zurück.
function createInvoiceForBooking(PDO $db, array $booking, string $type = 'invoice'): array {
    ensureInvoiceSchema($db);
    $stmt = $db->prepare('SELECT * FROM invoices WHERE booking_id = ? AND type = ?');
    $stmt->execute([$booking['id'], $type]);
    $existing = $stmt->fetch();
    if ($existing) {
        $existing['pdf_path'] = invoiceStorageDir() . '/' . $existing['pdf_filename'];
        $existing['already_existed'] = true;
        return $existing;
    }

    $reference = null;
    if ($type === 'storno') {
        $stmt = $db->prepare("SELECT invoice_number FROM invoices WHERE booking_id = ? AND type = 'invoice'");
        $stmt->execute([$booking['id']]);
        $reference = $stmt->fetchColumn() ?: null;
    }

    $db->beginTransaction();
    try {
        // Doppelprüfung in der Transaktion (Webhook-Wiederholung / parallele Aufrufe)
        $stmt = $db->prepare('SELECT * FROM invoices WHERE booking_id = ? AND type = ? FOR UPDATE');
        $stmt->execute([$booking['id'], $type]);
        $existing = $stmt->fetch();
        if ($existing) {
            $db->commit();
            $existing['pdf_path'] = invoiceStorageDir() . '/' . $existing['pdf_filename'];
            $existing['already_existed'] = true;
            return $existing;
        }
        $year = (int) date('Y');
        $db->prepare('INSERT INTO invoice_counter (year, last_number) VALUES (?, 0)
                      ON DUPLICATE KEY UPDATE year = year')->execute([$year]);
        $stmt = $db->prepare('SELECT last_number FROM invoice_counter WHERE year = ? FOR UPDATE');
        $stmt->execute([$year]);
        $next = (int) $stmt->fetchColumn() + 1;
        $db->prepare('UPDATE invoice_counter SET last_number = ? WHERE year = ?')->execute([$next, $year]);

        $prefix = $type === 'storno' ? 'ST' : 'RE';
        $number = sprintf('%s-%d-%04d', $prefix, $year, $next);
        $total = (int) $booking['total_price_cents'] * ($type === 'storno' ? -1 : 1);
        $filename = $number . '.pdf';
        $invoice = [
            'booking_id' => $booking['id'],
            'invoice_number' => $number,
            'type' => $type,
            'reference_invoice_number' => $reference,
            'total_price_cents' => $total,
            'vat_mode' => $booking['vat_mode'] ?? '19',
            'vat_food_share_percent' => (int) ($booking['vat_food_share_percent'] ?? 50),
            'pdf_filename' => $filename,
            'created_at' => date('Y-m-d H:i:s'),
        ];
        $stmt = $db->prepare(
            'INSERT INTO invoices (booking_id, invoice_number, type, reference_invoice_number,
             total_price_cents, vat_mode, vat_food_share_percent, pdf_filename)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $invoice['booking_id'], $number, $type, $reference, $total,
            $invoice['vat_mode'], $invoice['vat_food_share_percent'], $filename,
        ]);
        if ($type === 'invoice') {
            $db->prepare('UPDATE bookings SET invoice_number = ? WHERE id = ?')
               ->execute([$number, $booking['id']]);
        }
        $pdfPath = invoiceStorageDir() . '/' . $filename;
        if (file_put_contents($pdfPath, invoiceBuildPdf($booking, $invoice)) === false) {
            throw new RuntimeException('Rechnungs-PDF konnte nicht gespeichert werden.');
        }
        $db->commit();
        $invoice['pdf_path'] = $pdfPath;
        $invoice['already_existed'] = false;
        return $invoice;
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

function markInvoiceEmailSent(PDO $db, string $invoiceNumber): void {
    $db->prepare('UPDATE invoices SET email_sent_at = NOW() WHERE invoice_number = ?')
       ->execute([$invoiceNumber]);
}
