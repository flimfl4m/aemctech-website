<?php
// What every public form shares: the order of checks, the fields, the spam rules.
declare(strict_types=1);

final class Forms
{
    public const TOPICS = ['engineering' => 'Engineering', 'automotive' => 'Automotive', 'odm-oem' => 'ODM and OEM products', 'technology' => 'Technology advancement', 'products' => 'Products', 'other' => 'Other'];

    /** Method, origin, size, honeypot. Returns the input and whether this is Deploy's dry run. */
    public static function open(string $allow = 'POST'): array
    {
        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
            header('Allow: ' . $allow);
            json_out(['ok' => false, 'error' => 'method'], 405);
        }
        $dry = ($_GET['dry_run'] ?? '') === '1' && ($_SERVER['HTTP_X_REBUILDLY_DRY_RUN'] ?? '') === '1';
        if (isset($_SERVER['HTTP_ORIGIN']) && !origin_matches()) {
            json_out(['ok' => false, 'error' => 'origin'], 403);
        }
        $in = read_input();
        if (is_string($in['website'] ?? null) && trim($in['website']) !== '') {
            error_log('[forms] honeypot');
            json_out(['ok' => true]);
        }
        return [$in, $dry];
    }

    /** After validation: errors, then fill time and rate limit (not for a dry run), then the dry run stops. */
    public static function gate(array $in, array $err, bool $dry, string $name, array $limits, ?callable $beforeDryStop = null): void
    {
        if ($err) {
            json_out(['ok' => false, 'errors' => $err], 422);
        }
        if (!$dry) {
            if (!is_numeric($in['_elapsed'] ?? null) || (float) $in['_elapsed'] < 3000) {
                json_out(['ok' => false, 'errors' => ['_elapsed' => 'too_fast']], 422);
            }
            if (!RateLimit::hit($name, ip_hash(), $limits)) {
                json_out(['ok' => false, 'error' => 'rate_limited'], 429);
            }
            return;
        }
        if ($beforeDryStop) {
            $beforeDryStop();
        }
        json_out(['ok' => true, 'dry_run' => true]);
    }

    public static function person(array $in, array &$err): array
    {
        return ['name' => self::text($in, 'name', $err, 2, 100, false), 'email' => self::email($in, $err)];
    }

    public static function email(array $in, array &$err): string
    {
        $v = is_string($in['email'] ?? null) ? trim($in['email'], ' ') : '';
        if ($v === '') {
            $err['email'] = 'required';
        } elseif (strlen($v) > 190 || preg_match('/[\x00-\x1F\x7F]/', $v) || filter_var($v, FILTER_VALIDATE_EMAIL) === false) {
            $err['email'] = 'invalid';
        }
        return $v;
    }

    public static function phone(array $in, array &$err, bool $required): string
    {
        $v = is_scalar($in['phone'] ?? null) ? trim((string) $in['phone'], ' ') : '';
        if ($v === '') {
            if ($required) {
                $err['phone'] = 'required';
            }
        } elseif (strlen($v) > 40 || !preg_match('/^[0-9+(). \/x-]+\z/i', $v) || preg_match_all('/[0-9]/', $v) < 6) {
            $err['phone'] = 'invalid';
        }
        return $v;
    }

    public static function text(array $in, string $field, array &$err, int $min, int $max, bool $multiline): string
    {
        $raw = $in[$field] ?? '';
        $v = is_scalar($raw) ? (string) $raw : '';
        if ($multiline) {
            $v = str_replace(["\r\n", "\r"], "\n", $v);
        }
        $v = trim($v, " \t\n");
        if ($v === '') {
            if ($min > 0) {
                $err[$field] = 'required';
            }
            return '';
        }
        if (!mb_check_encoding($v, 'UTF-8') || preg_match($multiline ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/' : '/[\x00-\x1F\x7F]/', (string) (is_scalar($raw) && !$multiline ? $raw : $v))) {
            $err[$field] = 'invalid';
        } elseif (mb_strlen($v) < $min) {
            $err[$field] = 'too_short';
        } elseif (mb_strlen($v) > $max) {
            $err[$field] = 'too_long';
        }
        return $v;
    }

    public static function consent(array $in, array &$err): void
    {
        if (!in_array($in['consent'] ?? null, ['1', 1, true, 'on', 'true'], true)) {
            $err['consent'] = 'required';
        }
    }

    /** One safe line for storing and mail: no control characters, cut to length. */
    public static function line(mixed $v, int $max): string
    {
        return mb_substr(trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', is_scalar($v) ? mb_scrub((string) $v) : '')), 0, $max);
    }
}
