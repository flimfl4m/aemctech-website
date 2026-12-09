<?php
declare(strict_types=1);

final class Orders
{
    public const STATUSES = ['new', 'confirmed', 'invoiced', 'paid', 'shipped', 'completed', 'cancelled'];
    public const NOTICE = 'This is an order request. Nothing is charged now. AEMC Technologies will confirm availability, shipping, any taxes and payment with you before the order is final.';
    public const COUNTRIES = [
        'US' => 'United States', 'AU' => 'Australia', 'AT' => 'Austria', 'BE' => 'Belgium', 'BR' => 'Brazil', 'BG' => 'Bulgaria', 'CA' => 'Canada', 'CL' => 'Chile', 'HR' => 'Croatia', 'CY' => 'Cyprus', 'CZ' => 'Czechia', 'DK' => 'Denmark', 'EE' => 'Estonia', 'FI' => 'Finland', 'FR' => 'France', 'DE' => 'Germany', 'GR' => 'Greece', 'HU' => 'Hungary', 'IS' => 'Iceland', 'IN' => 'India', 'IE' => 'Ireland', 'IL' => 'Israel', 'IT' => 'Italy', 'JP' => 'Japan', 'LV' => 'Latvia', 'LT' => 'Lithuania', 'LU' => 'Luxembourg', 'MT' => 'Malta', 'MX' => 'Mexico', 'NL' => 'Netherlands', 'NZ' => 'New Zealand', 'NO' => 'Norway', 'PL' => 'Poland', 'PT' => 'Portugal', 'RO' => 'Romania', 'SG' => 'Singapore', 'SK' => 'Slovakia', 'SI' => 'Slovenia', 'ZA' => 'South Africa', 'KR' => 'South Korea', 'ES' => 'Spain', 'SE' => 'Sweden', 'CH' => 'Switzerland', 'TW' => 'Taiwan', 'TR' => 'Türkiye', 'UA' => 'Ukraine', 'AE' => 'United Arab Emirates', 'GB' => 'United Kingdom',
    ];

    /** @return array<string, int>|null slug => quantity */
    public static function readItems(mixed $items): ?array
    {
        if (is_string($items)) {
            $items = json_decode($items, true);
        }
        if (!is_array($items) || !array_is_list($items) || count($items) < 1 || count($items) > 20) {
            return null;
        }
        $out = [];
        foreach ($items as $i) {
            $slug = is_array($i) ? ($i['slug'] ?? null) : null;
            $qty = is_array($i) ? ($i['qty'] ?? null) : null;
            if (!is_string($slug) || !valid_slug($slug) || isset($out[$slug]) || !(is_int($qty) || (is_string($qty) && preg_match('/^[0-9]{1,2}\z/', $qty))) || (int) $qty < 1 || (int) $qty > 20) {
                return null;
            }
            $out[$slug] = (int) $qty;
        }
        return $out;
    }

    /** The server prices the order. Stops with 409 when something is unavailable or the total changed. */
    public static function priceOrStop(array $items, mixed $expected): array
    {
        $lines = $gone = [];
        $sum = 0;
        foreach ($items as $slug => $qty) {
            $p = Catalog::publicProduct((string) $slug);
            $unit = $p ? Catalog::unit($p) : null;
            if ($unit === null) {
                $gone[] = (string) $slug;
                continue;
            }
            $lines[] = ['product_id' => $p['id'], 'slug' => $p['slug'], 'name' => $p['name'], 'sku' => $p['sku'], 'unit_price_cents' => $unit, 'quantity' => $qty, 'line_total_cents' => $unit * $qty];
            $sum += $unit * $qty;
        }
        if ($gone) {
            json_out(['ok' => false, 'error' => 'unavailable', 'slugs' => $gone], 409);
        }
        if ($expected !== null && (!is_numeric($expected) || (int) $expected !== $sum)) {
            json_out(['ok' => false, 'error' => 'price_changed', 'items' => self::publicLines($lines), 'subtotal_cents' => $sum], 409);
        }
        return [$lines, $sum];
    }

    private static function publicLines(array $lines): array
    {
        return array_map(static function (array $l): array {
            unset($l['product_id']);
            return $l;
        }, $lines);
    }

    public static function place(array $v, array $items, mixed $expected): array
    {
        [$lines, $sum] = self::priceOrStop($items, $expected);
        $pdo = db();
        $pdo->beginTransaction();
        try {
            for ($try = 0; ; $try++) {
                $number = 'AEMC-';
                for ($i = 0; $i < 8; $i++) {
                    $number .= 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0, 31)];
                }
                try {
                    q('INSERT INTO orders (number, name, email, phone, company, country, address1, address2, city, region, postal_code, notes, subtotal_cents, consent_at, ip_hash, user_agent) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),?,?)',
                        [$number, $v['name'], $v['email'], $v['phone'], $v['company'], $v['country'], $v['address1'], $v['address2'], $v['city'], $v['region'], $v['postal_code'], $v['notes'], $sum, ip_hash(), Forms::line($_SERVER['HTTP_USER_AGENT'] ?? '', 255)]);
                    break;
                } catch (PDOException $e) {
                    if ($try >= 4 || (string) $e->getCode() !== '23000') {
                        throw $e;
                    }
                }
            }
            $id = (int) $pdo->lastInsertId();
            foreach ($lines as $l) {
                q('INSERT INTO order_items (order_id, product_id, slug, name, sku, unit_price_cents, quantity, line_total_cents) VALUES (?,?,?,?,?,?,?,?)', [$id, $l['product_id'], $l['slug'], $l['name'], $l['sku'], $l['unit_price_cents'], $l['quantity'], $l['line_total_cents']]);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        self::mail($id, $number, $v, $lines, $sum);
        return ['number' => $number, 'items' => self::publicLines($lines), 'subtotal_cents' => $sum];
    }

    private static function mail(int $id, string $number, array $v, array $lines, int $sum): void
    {
        $list = '';
        foreach ($lines as $l) {
            $list .= "\n  {$l['quantity']} × {$l['name']}" . ($l['sku'] !== '' && $l['sku'] !== $l['name'] ? " (SKU {$l['sku']})" : '') . ' at ' . money($l['unit_price_cents']) . ' = ' . money($l['line_total_cents']);
        }
        $address = implode(', ', array_filter([$v['address1'], $v['address2'], $v['city'], $v['region'], $v['postal_code'], self::COUNTRIES[$v['country']]], static fn ($x) => $x !== ''));
        $sent = Mailer::toBusiness("[AEMC] Order request $number — {$v['name']}", ['Order' => $number, 'Items' => $list, 'Subtotal' => money($sum), 'Name' => $v['name'], 'Company' => $v['company'] ?: '(not given)', 'Email' => $v['email'], 'Phone' => $v['phone'], 'Address' => $address, 'Notes' => $v['notes'] !== '' ? "\n" . $v['notes'] : '(none)', 'Sent' => Mailer::phoenixTime()], $v['email'], $v['name']);
        Mailer::send($v['email'], "Your AEMC Technologies order request $number", "Hello {$v['name']},\n\nThank you. We have received your order request $number.\n$list\n\nSubtotal: " . money($sum) . "\n\n" . self::NOTICE . "\n\nQuestions? Call +1 (602) 284-4777 or email info@advancedemc.com.\n\nAEMC Technologies\n12620 N Cave Creek Rd, Phoenix, AZ, 85022\n");
        if ($sent) {
            q('UPDATE orders SET mail_sent = 1 WHERE id = ?', [$id]);
        }
    }
}
