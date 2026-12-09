<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
$me = Auth::need(true);
$list = static fn (): array => ['ok' => true, 'rows' => q('SELECT id, email, name, role, must_change_password, disabled_at, last_login_at, created_at FROM admin_users ORDER BY id')->fetchAll()];
if ($method === 'GET') {
    json_out($list());
}
$in = read_input();
$id = Admin::int($in['id'] ?? 0);
$role = ($in['role'] ?? '') === 'owner' ? 'owner' : 'editor';
$err = [];
switch ($in['action'] ?? '') {
    case 'add':
        $who = Forms::person($in, $err);
        $email = mb_strtolower($who['email']);
        if ($p = Auth::passwordError($in['password'] ?? null, $email)) {
            $err['password'] = $p;
        }
        if (q('SELECT 1 FROM admin_users WHERE email = ?', [$email])->fetchColumn()) {
            $err['email'] = 'taken';
        }
        Admin::errors($err);
        q('INSERT INTO admin_users (email, name, password_hash, role, must_change_password) VALUES (?,?,?,?,1)', [$email, $who['name'], password_hash($in['password'], PASSWORD_DEFAULT), $role]);
        Auth::audit('create', 'user', (int) db()->lastInsertId(), ['email' => $email, 'role' => $role]);
        json_out($list());
        // no break: it exits
    case 'update':
        $u = Admin::row('admin_users', $id);
        $disable = !empty($in['disabled']);
        if ($id === $me['user_id'] && $disable) {
            Admin::fail('yourself', 409);
        }
        db()->beginTransaction();
        // Locking the owners keeps two requests from each removing "the other" last one.
        $owners = q("SELECT id FROM admin_users WHERE role = 'owner' AND disabled_at IS NULL FOR UPDATE")->fetchAll(PDO::FETCH_COLUMN);
        if (array_map('intval', $owners) === [$id] && ($role !== 'owner' || $disable)) {
            db()->rollBack();
            Admin::fail('last_owner', 409);
        }
        q('UPDATE admin_users SET role = ?, disabled_at = ? WHERE id = ?', [$role, $disable ? ($u['disabled_at'] ?? Auth::at(0)) : null, $id]);
        if ($disable) {
            q('DELETE FROM admin_sessions WHERE user_id = ?', [$id]);
        }
        db()->commit();
        Auth::audit('update', 'user', $id, ['email' => $u['email'], 'role' => $role, 'disabled' => $disable]);
        json_out($list());
        // no break: it exits
    case 'password':
        $u = Admin::row('admin_users', $id);
        if ($id === $me['user_id']) {
            Admin::fail('yourself', 409);
        }
        if ($p = Auth::passwordError($in['password'] ?? null, $u['email'])) {
            Admin::errors(['password' => $p]);
        }
        Auth::setPassword($id, $in['password'], true);
        Auth::audit('password_set', 'user', $id, ['email' => $u['email']]);
        json_out($list());
}
Admin::fail('action');
