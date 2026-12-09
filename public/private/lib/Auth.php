<?php
// Admin sign-in, sessions, CSRF, roles and the audit log.
declare(strict_types=1);

final class Auth
{
    public const COOKIE = 'aemc_admin';
    private const IDLE = 1800;
    private const LIFE = 43200;
    private static ?array $me = null;

    /** Every admin endpoint starts here. A POST must come from this site, whatever it does. */
    public static function begin(): string
    {
        allow_methods('GET', 'POST');
        $m = $_SERVER['REQUEST_METHOD'];
        if ($m === 'POST' && !origin_matches()) {
            json_out(['ok' => false, 'error' => 'origin'], 403);
        }
        header('X-Frame-Options: DENY');
        header('Referrer-Policy: same-origin');
        return $m;
    }

    /** The signed-in user, or 401. A POST also needs the session's CSRF token; owner actions need an owner. */
    public static function need(bool $owner = false, bool $evenIfMustChange = false): array
    {
        $s = self::current();
        if (!$s) {
            json_out(['ok' => false, 'error' => 'signed_out', 'setup' => self::setupNeeded()], 401);
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && !hash_equals($s['csrf_token'], (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) {
            json_out(['ok' => false, 'error' => 'csrf'], 403);
        }
        if ($s['must_change_password'] && !$evenIfMustChange) {
            json_out(['ok' => false, 'error' => 'must_change_password'], 403);
        }
        if ($owner) {
            self::owner();
        }
        return $s;
    }

    /** Call inside an action that only owners may take. */
    public static function owner(): void
    {
        if ((self::current()['role'] ?? '') !== 'owner') {
            json_out(['ok' => false, 'error' => 'owner_only'], 403);
        }
    }

    public static function id(): ?int
    {
        return self::$me ? self::$me['user_id'] : null;
    }

    public static function current(): ?array
    {
        if (self::$me) {
            return self::$me;
        }
        $t = $_COOKIE[self::COOKIE] ?? '';
        if (!is_string($t) || !preg_match('/^[0-9a-f]{64}\z/', $t)) {
            return null;
        }
        $s = q('SELECT s.id, s.user_id, s.csrf_token, s.last_seen_at, u.email, u.name, u.role, u.must_change_password FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ? AND s.last_seen_at > ? AND u.disabled_at IS NULL', [hash('sha256', $t), self::at(0), self::at(-self::IDLE)])->fetch();
        if (!$s) {
            return null;
        }
        $s['user_id'] = (int) $s['user_id'];
        $s['must_change_password'] = (bool) $s['must_change_password'];
        if ($s['last_seen_at'] < self::at(-60)) {
            q('UPDATE admin_sessions SET last_seen_at = ? WHERE id = ?', [self::at(0), $s['id']]);
        }
        return self::$me = $s;
    }

    public static function at(int $offset): string
    {
        return gmdate('Y-m-d H:i:s', time() + $offset);
    }

    public static function publicUser(array $s): array
    {
        return ['id' => $s['user_id'], 'name' => $s['name'], 'email' => $s['email'], 'role' => $s['role'], 'mustChange' => $s['must_change_password']];
    }

    // ---------------------------------------------------------------- signing in and out
    /** One generic error for every reason, and a hash check even for an unknown address. */
    public static function login(string $email, string $password): array
    {
        $email = mb_strtolower(trim($email));
        $ok = RateLimit::hit('login-ip', ip_hash(), [[20, 900]]);
        $ok = RateLimit::hit('login', $email, [[5, 900]]) && $ok;
        if (!$ok) {
            self::audit('login_locked', 'user', null, ['email' => mb_substr($email, 0, 190)]);
            json_out(['ok' => false, 'error' => 'locked'], 429);
        }
        $u = q('SELECT * FROM admin_users WHERE email = ?', [mb_substr($email, 0, 190)])->fetch();
        $good = password_verify($password, $u ? $u['password_hash'] : '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG');
        if (!$u || !$good || $u['disabled_at'] !== null) {
            self::audit('login_failed', 'user', $u ? (int) $u['id'] : null, ['email' => mb_substr($email, 0, 190)]);
            json_out(['ok' => false, 'error' => 'bad_login'], 401);
        }
        RateLimit::clear('login', $email, 900);
        if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) {
            q('UPDATE admin_users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
        }
        return self::open((int) $u['id']);
    }

    /** A new session with a new token. */
    public static function open(int $userId): array
    {
        self::close();
        $t = bin2hex(random_bytes(32));
        q('DELETE FROM admin_sessions WHERE expires_at < ? OR last_seen_at < ?', [self::at(0), self::at(-self::IDLE)]);
        q('INSERT INTO admin_sessions (user_id, token_hash, csrf_token, ip_hash, user_agent, last_seen_at, expires_at) VALUES (?,?,?,?,?,?,?)',
            [$userId, hash('sha256', $t), bin2hex(random_bytes(32)), ip_hash(), Forms::line($_SERVER['HTTP_USER_AGENT'] ?? '', 255), self::at(0), self::at(self::LIFE)]);
        q('UPDATE admin_users SET last_login_at = ? WHERE id = ?', [self::at(0), $userId]);
        self::cookie($t, 0);
        $_COOKIE[self::COOKIE] = $t;
        $s = self::current();
        self::audit('login', 'user', $userId);
        return $s;
    }

    public static function close(): void
    {
        $t = $_COOKIE[self::COOKIE] ?? '';
        if (is_string($t) && $t !== '') {
            q('DELETE FROM admin_sessions WHERE token_hash = ?', [hash('sha256', $t)]);
        }
        self::$me = null;
        unset($_COOKIE[self::COOKIE]);
    }

    public static function cookie(string $value, int $expires): void
    {
        setcookie(self::COOKIE, $value, ['expires' => $expires, 'path' => '/api/admin/', 'secure' => str_starts_with(site_origin(), 'https://') && !preg_match('/^(127\.0\.0\.1|localhost)/', (string) ($_SERVER['HTTP_HOST'] ?? '')), 'httponly' => true, 'samesite' => 'Strict']);
    }

    /** At least 12 characters and not the email address. bcrypt reads 72 bytes, so longer is refused, not cut. */
    public static function passwordError(mixed $p, string $email): ?string
    {
        if (!is_string($p) || mb_strlen($p) < 12) {
            return 'too_short';
        }
        if (strlen($p) > 72 || str_contains($p, "\0")) {
            return 'too_long';
        }
        return strcasecmp(trim($p), $email) === 0 ? 'is_email' : null;
    }

    public static function setPassword(int $userId, string $password, bool $mustChange): void
    {
        q('UPDATE admin_users SET password_hash = ?, must_change_password = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), (int) $mustChange, $userId]);
        q('DELETE FROM admin_sessions WHERE user_id = ?', [$userId]);
        q('DELETE FROM password_resets WHERE user_id = ?', [$userId]);
    }

    // ---------------------------------------------------------------- the first admin
    public static function setupNeeded(): bool
    {
        if ((int) q('SELECT COUNT(*) FROM admin_users')->fetchColumn() > 0) {
            return false;
        }
        $dir = Publisher::stateDir();
        if ($dir !== null && !is_file("$dir/setup-token.txt")) {
            $f = @fopen("$dir/setup-token.txt", 'x');
            if ($f) {
                fwrite($f, bin2hex(random_bytes(32)) . "\n");
                fclose($f);
                @chmod("$dir/setup-token.txt", 0600);
            }
        }
        return true;
    }

    public static function audit(string $action, string $entity = '', ?int $id = null, array $detail = []): void
    {
        q('INSERT INTO audit_log (user_id, action, entity, entity_id, detail, ip_hash) VALUES (?,?,?,?,?,?)', [self::id(), $action, $entity, $id, $detail ? json_encode($detail, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE) : null, ip_hash()]);
    }
}
