<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

// forgot: mails a link. reset: uses it. change: while signed in.
allow_methods('POST');
Auth::begin();
$in = read_input();
$new = $in['password'] ?? null;
switch ($in['action'] ?? '') {
    case 'forgot':
        $email = is_string($in['email'] ?? null) ? mb_strtolower(trim($in['email'])) : '';
        $ok = RateLimit::hit('forgot-ip', ip_hash(), [[10, 3600]]);
        if (RateLimit::hit('forgot', $email, [[3, 3600]]) && $ok) {
            $u = q('SELECT id, name, email FROM admin_users WHERE email = ? AND disabled_at IS NULL', [mb_substr($email, 0, 190)])->fetch();
            if ($u) {
                $t = bin2hex(random_bytes(32));
                q('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)', [$u['id'], hash('sha256', $t), Auth::at(1800)]);
                Mailer::send($u['email'], 'Reset your AEMC Technologies admin password', "Hello {$u['name']},\n\nUse this link within 30 minutes to choose a new password. It works once.\n\n" . site_origin() . "/admin/#/reset/$t\n\nIf you did not ask for this, ignore this message: your password has not changed.\n");
                Auth::audit('password_forgot', 'user', (int) $u['id']);
            }
        }
        json_out(['ok' => true]);
        // no break: json_out exits
    case 'reset':
        if (!RateLimit::hit('reset', ip_hash(), [[20, 3600]])) {
            Admin::fail('locked', 429);
        }
        $t = is_string($in['token'] ?? null) ? $in['token'] : '';
        $r = q('SELECT r.id, r.user_id, u.email FROM password_resets r JOIN admin_users u ON u.id = r.user_id WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > ? AND u.disabled_at IS NULL', [hash('sha256', $t), Auth::at(0)])->fetch();
        if (!$r) {
            Admin::fail('bad_link', 410);
        }
        if ($p = Auth::passwordError($new, $r['email'])) {
            Admin::errors(['password' => $p]);
        }
        if (q('UPDATE password_resets SET used_at = ? WHERE id = ? AND used_at IS NULL', [Auth::at(0), $r['id']])->rowCount() !== 1) {
            Admin::fail('bad_link', 410);
        }
        Auth::setPassword((int) $r['user_id'], $new, false);
        RateLimit::clear('login', $r['email'], 900);
        Auth::audit('password_reset', 'user', (int) $r['user_id']);
        json_out(['ok' => true]);
        // no break: json_out exits
    case 'change':
        $me = Auth::need(false, true);
        if (!RateLimit::hit('change', (string) $me['user_id'], [[10, 900]])) {
            Admin::fail('locked', 429);
        }
        $hash = (string) q('SELECT password_hash FROM admin_users WHERE id = ?', [$me['user_id']])->fetchColumn();
        if (!is_string($in['current'] ?? null) || !password_verify($in['current'], $hash)) {
            Admin::errors(['current' => 'wrong']);
        }
        if ($p = Auth::passwordError($new, $me['email']) ?? ($new === $in['current'] ? 'same' : null)) {
            Admin::errors(['password' => $p]);
        }
        Auth::setPassword($me['user_id'], $new, false);
        $s = Auth::open($me['user_id']);
        Auth::audit('password_change', 'user', $me['user_id']);
        json_out(['ok' => true, 'user' => Auth::publicUser($s), 'csrf' => $s['csrf_token']]);
}
Admin::fail('action');
