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

// Gestaltete PDF-Erzeugung ohne Zusatz-Library (Helvetica, A4, Logo eingebettet)
function invoiceBuildPdf(array $booking, array $invoice): string {
    require_once __DIR__ . '/invoice-logo.php';
    $isStorno = $invoice['type'] === 'storno';
    $total = (int) $invoice['total_price_cents'];
    $lines = invoiceVatLines($total, $invoice['vat_mode'], (int) $invoice['vat_food_share_percent']);
    $date = date('d.m.Y', strtotime($invoice['created_at'] ?? 'now'));
    $company = invoiceConfig('INVOICE_COMPANY_NAME', 'Hotel & Restaurant Alter Krug Kallinchen');
    $owner = invoiceConfig('INVOICE_OWNER', 'Inh. Marco Hinrichs');
    $address = invoiceConfig('INVOICE_ADDRESS', "Hauptstraße 15\n15806 Zossen OT Kallinchen");
    $taxNumber = invoiceConfig('INVOICE_TAX_NUMBER', '');
    $vatId = invoiceConfig('INVOICE_VAT_ID', '');
    $phone = invoiceConfig('INVOICE_PHONE', '+49 (0) 33769 8980');
    $email = invoiceConfig('INVOICE_EMAIL', 'info@alter-krug-kallinchen.de');
    $bank = invoiceConfig('INVOICE_BANK', '');

    // Firmenfarben: Braun/Orange aus Logo und Website-Primary (#b14e15)
    $brown = '0.545 0.263 0.082';
    $primary = '0.694 0.310 0.086';
    $gold = '0.851 0.557 0.106';
    $dark = '0.16 0.14 0.12';
    $gray = '0.42 0.40 0.38';
    $light = '0.976 0.949 0.918';
    $lineGray = '0.85 0.80 0.74';

    $c = '';
    $text = function (float $x, float $y, string $t, float $size = 10, bool $bold = false, string $color = '0.16 0.14 0.12', string $align = 'left') use (&$c) {
        if ($align === 'right') $x -= strlen($t) * $size * 0.52;
        if ($align === 'center') $x -= strlen($t) * $size * 0.26;
        $font = $bold ? 'F2' : 'F1';
        $c .= "$color rg BT /$font $size Tf " . round($x, 1) . ' ' . round($y, 1) . ' Td (' . invoicePdfEscape($t) . ") Tj ET\n";
    };
    $rect = function (float $x, float $y, float $w, float $h, string $color) use (&$c) {
        $c .= "$color rg $x $y $w $h re f\n";
    };
    $hline = function (float $x1, float $x2, float $y, string $color, float $w = 0.7) use (&$c) {
        $c .= "$color RG $w w $x1 $y m $x2 $y l S\n";
    };

    // Kopf: Logo links, Firmendaten rechts
    [$logoW, $logoH] = invoiceLogoSize();
    $drawW = 215; $drawH = $drawW * $logoH / $logoW;
    $c .= "q $drawW 0 0 " . round($drawH, 1) . ' 48 ' . round(842 - 36 - $drawH, 1) . " cm /Im1 Do Q\n";
    $ry = 792;
    $text(547, $ry, $company, 10.5, true, $brown, 'right'); $ry -= 14;
    $text(547, $ry, $owner, 9.5, false, $dark, 'right'); $ry -= 13;
    foreach (explode("\n", $address) as $line) { $text(547, $ry, trim($line), 9.5, false, $dark, 'right'); $ry -= 13; }
    $text(547, $ry, 'Tel. ' . $phone, 9.5, false, $gray, 'right'); $ry -= 13;
    $text(547, $ry, $email, 9.5, false, $gray, 'right');
    $rect(48, 706, 499, 2.6, $primary);
    $rect(48, 703.4, 499, 0.8, $gold);

    // Titel + Rechnungsdaten
    $text(48, 668, $isStorno ? 'Stornorechnung' : 'Rechnung', 26, true, $brown);
    $meta = [
        [($isStorno ? 'Stornorechnungsnr.' : 'Rechnungsnummer'), $invoice['invoice_number']],
        ['Rechnungsdatum', $date],
        ['Leistungsdatum', $booking['event_date']],
    ];
    if ($isStorno && !empty($invoice['reference_invoice_number'])) {
        $meta[] = ['Bezug', 'Rechnung ' . $invoice['reference_invoice_number']];
    }
    $my = 682;
    foreach ($meta as [$k, $v]) {
        $text(400, $my, $k . ':', 9.5, false, $gray);
        $text(547, $my, (string) $v, 9.5, true, $dark, 'right');
        $my -= 15;
    }

    // Empfänger
    $text(48, 632, 'RECHNUNGSEMPFÄNGER', 8, true, $primary);
    $text(48, 616, $booking['customer_name'], 11, true, $dark);
    $text(48, 601, $booking['customer_email'], 10, false, $gray);

    // Leistungstabelle
    $ty = 566;
    $rect(48, $ty - 6, 499, 24, $brown);
    $text(58, $ty + 2, 'Leistung', 9.5, true, '1 1 1');
    $text(360, $ty + 2, 'Netto', 9.5, true, '1 1 1', 'right');
    $text(445, $ty + 2, 'MwSt.', 9.5, true, '1 1 1', 'right');
    $text(537, $ty + 2, 'Brutto', 9.5, true, '1 1 1', 'right');
    $ty -= 30;
    $text(58, $ty, $booking['event_title'], 11, true, $dark); $ty -= 15;
    $seats = (int) $booking['seats'];
    $text(58, $ty, $booking['event_date'] . '  ·  ' . $seats . ($seats === 1 ? ' Platz' : ' Plätze'), 9.5, false, $gray);
    $ty -= 24;
    foreach ($lines as $i => $line) {
        if ($i % 2 === 0) $rect(48, $ty - 7, 499, 22, $light);
        $text(58, $ty, $line['label'] . ' (' . $line['rate'] . ' % MwSt.)', 10, false, $dark);
        $text(360, $ty, invoiceFormatCents($line['net']), 10, false, $dark, 'right');
        $text(445, $ty, invoiceFormatCents($line['vat']), 10, false, $dark, 'right');
        $text(537, $ty, invoiceFormatCents($line['gross']), 10, false, $dark, 'right');
        $ty -= 22;
    }
    $hline(48, 547, $ty + 8, $lineGray);
    $ty -= 14;
    $netTotal = array_sum(array_column($lines, 'net'));
    $vatTotal = array_sum(array_column($lines, 'vat'));
    $text(445, $ty, 'Nettobetrag', 10, false, $gray, 'right');
    $text(537, $ty, invoiceFormatCents($netTotal), 10, false, $dark, 'right'); $ty -= 16;
    $text(445, $ty, 'MwSt. gesamt', 10, false, $gray, 'right');
    $text(537, $ty, invoiceFormatCents($vatTotal), 10, false, $dark, 'right'); $ty -= 10;
    $rect(330, $ty - 24, 217, 32, $light);
    $rect(330, $ty - 24, 3, 32, $primary);
    $text(344, $ty - 13, $isStorno ? 'Gesamtbetrag (Storno)' : 'Gesamtbetrag', 11, true, $brown);
    $text(537, $ty - 13, invoiceFormatCents($total), 13, true, $brown, 'right');
    $ty -= 58;
    $text(48, $ty, $isStorno
        ? 'Diese Stornorechnung hebt die oben genannte Rechnung auf. Der Betrag wird erstattet.'
        : 'Betrag wurde bereits per Online-Zahlung (Stripe) beglichen. Vielen Dank für Ihre Buchung!', 10, false, $dark);
    $ty -= 16;
    $text(48, $ty, 'Ihr Team vom Alter Krug Kallinchen am Motzener See', 10, false, $gray);

    // Fußzeile
    $hline(48, 547, 86, $gold, 1.2);
    $taxLine = [];
    if ($taxNumber !== '') $taxLine[] = 'Steuernummer: ' . $taxNumber;
    if ($vatId !== '') $taxLine[] = 'USt-IdNr.: ' . $vatId;
    if (!$taxLine) $taxLine[] = 'Steuernummer/USt-IdNr.: wird nachgetragen';
    $foot = $company . ' · ' . $owner . ' · ' . str_replace("\n", ', ', $address);
    $text(297.5, 70, $foot, 8, false, $gray, 'center');
    $text(297.5, 57, implode(' · ', $taxLine) . ' · Tel. ' . $phone . ' · ' . $email, 8, false, $gray, 'center');
    if ($bank !== '') $text(297.5, 44, $bank, 8, false, $gray, 'center');

    $logo = invoiceLogoJpeg();
    $objects = [];
    $objects[] = '<< /Type /Catalog /Pages 2 0 R >>';
    $objects[] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    $objects[] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] '
        . '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 6 0 R >>';
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    $objects[] = '<< /Length ' . strlen($c) . " >>\nstream\n" . $c . 'endstream';
    $objects[] = '<< /Type /XObject /Subtype /Image /Width ' . $logoW . ' /Height ' . $logoH
        . ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' . strlen($logo)
        . " >>\nstream\n" . $logo . "\nendstream";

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
