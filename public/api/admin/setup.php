<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

// The first owner, once, with the token from private/state/setup-token.txt.
allow_methods('POST');
Auth::begin();
if (!Auth::setupNeeded()) {
    Admin::fail('already_set_up', 409);
}
if (!RateLimit::hit('setup', ip_hash(), [[10, 900]])) {
    Admin::fail('locked', 429);
}
$in = read_input();
$file = PRIVATE_DIR . '/state/setup-token.txt';
$token = trim((string) @file_get_contents($file));
if ($token === '') {
    Admin::fail('not_writable', 500);
}
if (!is_string($in['token'] ?? null) || !hash_equals($token, trim($in['token']))) {
    Admin::fail('bad_token', 403);
}
$err = [];
$who = Forms::person($in, $err);
if ($p = Auth::passwordError($in['password'] ?? null, $who['email'])) {
    $err['password'] = $p;
}
Admin::errors($err);
// Only one request can delete the file, so only one can go on.
if (!@unlink($file)) {
    Admin::fail('already_set_up', 409);
}
q("INSERT INTO admin_users (email, name, password_hash, role) VALUES (?,?,?,'owner')", [mb_strtolower($who['email']), $who['name'], password_hash($in['password'], PASSWORD_DEFAULT)]);
$id = (int) db()->lastInsertId();
$s = Auth::open($id);
Auth::audit('setup', 'user', $id);
json_out(['ok' => true, 'user' => Auth::publicUser($s), 'csrf' => $s['csrf_token']]);
