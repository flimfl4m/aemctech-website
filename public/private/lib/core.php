<?php
// Config, database, JSON and small helpers. Classes in this folder load on first use.
declare(strict_types=1);

spl_autoload_register(static function (string $class): void {
    if (preg_match('/^[A-Za-z]+$/', $class) && is_file(__DIR__ . "/$class.php")) {
        require __DIR__ . "/$class.php";
    }
});

function config(): array
{
    static $c = null;
    return $c ??= is_file(PRIVATE_DIR . '/config.php') ? require PRIVATE_DIR . '/config.php' : [];
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config()['db'] ?? [];
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['host'] ?? 'localhost', (int) ($c['port'] ?? 3306), $c['name'] ?? '');
        $pdo = new PDO($dsn, $c['user'] ?? '', $c['password'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 5,
        ]);
        $pdo->exec("SET time_zone = '+00:00'");
    }
    return $pdo;
}

/** Runs a prepared statement and returns it. */
function q(string $sql, array $args = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($args);
    return $st;
}

/** The site's folder, from the request (symlinked hosts make __DIR__ unreliable). */
function site_root(): string
{
    $file = (string) ($_SERVER['SCRIPT_FILENAME'] ?? '');
    $name = (string) ($_SERVER['SCRIPT_NAME'] ?? '');
    if ($name !== '' && str_ends_with($file, $name)) {
        return substr($file, 0, -strlen($name));
    }
    return dirname(PRIVATE_DIR);
}

/** @return never */
function json_out(array $data, int $status = 200, bool $noStore = true): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    if ($noStore) {
        header('Cache-Control: no-store');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') {
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }
    exit;
}

function allow_methods(string ...$methods): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        json_out(['ok' => false, 'error' => 'method'], 405);
    }
}

function e(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

function valid_slug(string $s, int $max = 81): bool
{
    return strlen($s) <= $max && preg_match('/^[a-z0-9][a-z0-9-]*\z/', $s) === 1;
}

function money(int $cents): string
{
    return '$' . number_format($cents / 100, 2, '.', ',');
}

function decode(?string $json): array
{
    $v = json_decode((string) $json, true);
    return is_array($v) ? $v : [];
}

function setting(string $name, string $default = ''): string
{
    $v = q('SELECT value FROM settings WHERE name = ?', [$name])->fetchColumn();
    return $v === false ? $default : (string) $v;
}

function set_setting(string $name, string $value): void
{
    q('INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [$name, $value]);
}

/** Addresses are never stored raw: a hash with a salt that changes every day. */
function ip_hash(): string
{
    static $h = null;
    if ($h === null) {
        $today = gmdate('Y-m-d');
        $salt = setting('ip_salt');
        if (!str_starts_with($salt, $today)) {
            $salt = $today . '|' . bin2hex(random_bytes(16));
            set_setting('ip_salt', $salt);
        }
        $h = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $salt);
    }
    return $h;
}

/** Scheme and host for links that must work where the code runs; only for hosts on this list. */
function site_origin(): string
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if (preg_match('/^(?:(?:www\.)?aemctech\.com|(?:127\.0\.0\.1|localhost)(?::\d{1,5})?)\z/', $host)) {
        $https = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || (int) ($_SERVER['SERVER_PORT'] ?? 0) === 443 || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
        return ($https ? 'https://' : 'http://') . $host;
    }
    return rtrim((string) (config()['site_url'] ?? 'https://aemctech.com'), '/');
}

/** JSON or form input, whichever was sent. */
function read_input(int $maxBytes = 65536): array
{
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBytes) {
        json_out(['ok' => false, 'error' => 'too_large'], 413);
    }
    if (str_starts_with(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) {
        $raw = (string) file_get_contents('php://input', false, null, 0, $maxBytes + 1);
        if (strlen($raw) > $maxBytes) {
            json_out(['ok' => false, 'error' => 'too_large'], 413);
        }
        $in = json_decode($raw, true);
        return is_array($in) ? $in : [];
    }
    return $_POST;
}

function origin_matches(): bool
{
    $h = parse_url((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
    $host = ($h['host'] ?? '') . (isset($h['port']) ? ':' . $h['port'] : '');
    return $host !== '' && strcasecmp($host, (string) ($_SERVER['HTTP_HOST'] ?? '')) === 0;
}
