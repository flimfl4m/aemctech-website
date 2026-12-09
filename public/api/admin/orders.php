<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
$me = Auth::need();

function order(int $id): array
{
    $o = Admin::row('orders', $id);
    unset($o['ip_hash'], $o['user_agent']);
    $o['country_name'] = Orders::COUNTRIES[$o['country']] ?? $o['country'];
    $o['items'] = q('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [$id])->fetchAll();
    $o['log'] = q("SELECT a.action, a.detail, a.created_at, u.name FROM audit_log a LEFT JOIN admin_users u ON u.id = a.user_id WHERE a.entity = 'order' AND a.entity_id = ? ORDER BY a.id DESC", [$id])->fetchAll();
    return $o;
}

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        json_out(['ok' => true, 'order' => order(Admin::int($_GET['id']))]);
    }
    $where = ['1 = 1'];
    $args = [];
    if (in_array($s = Admin::param('status'), Orders::STATUSES, true)) {
        $where[] = 'status = ?';
        $args[] = $s;
    }
    foreach (['from' => ['>=', ' 00:00:00'], 'to' => ['<=', ' 23:59:59']] as $k => [$op, $t]) {
        if (preg_match('/^\d{4}-\d{2}-\d{2}\z/', $d = Admin::param($k))) {
            $where[] = "created_at $op ?";
            $args[] = $d . $t;
        }
    }
    if (($s = Admin::param('q')) !== '') {
        $where[] = '(number LIKE ? OR name LIKE ? OR email LIKE ? OR company LIKE ?)';
        array_push($args, ...array_fill(0, 4, Admin::like($s)));
    }
    $from = 'orders WHERE ' . implode(' AND ', $where);
    if (Admin::param('csv') === '1') {
        Auth::audit('export', 'order');
        Admin::csv('orders', ['Number', 'Date (UTC)', 'Status', 'Name', 'Company', 'Email', 'Phone', 'Address 1', 'Address 2', 'City', 'Region', 'Postal code', 'Country', 'Items', 'Subtotal (USD)', 'Notes'],
            q("SELECT number, created_at, status, name, company, email, phone, address1, address2, city, region, postal_code, country, (SELECT GROUP_CONCAT(CONCAT(i.quantity, ' x ', i.name) SEPARATOR '; ') FROM order_items i WHERE i.order_id = orders.id), ROUND(subtotal_cents / 100, 2), notes FROM $from ORDER BY id DESC", $args)->fetchAll(PDO::FETCH_NUM));
    }
    json_out(Admin::page('id, number, status, name, company, email, subtotal_cents, mail_sent, created_at', $from, $args, 'id DESC'));
}
$in = read_input();
$o = Admin::row('orders', Admin::int($in['id'] ?? 0));
$id = (int) $o['id'];
if (($in['action'] ?? '') === 'update') {
    $err = [];
    $note = Forms::text($in, 'admin_note', $err, 0, 5000, true);
    $status = in_array($in['status'] ?? '', Orders::STATUSES, true) ? $in['status'] : $err['status'] = 'invalid';
    Admin::errors($err);
    q('UPDATE orders SET status = ?, admin_note = ?, handled_by = ? WHERE id = ?', [$status, $note, $me['user_id'], $id]);
    if ($status !== $o['status']) {
        Auth::audit('status', 'order', $id, ['number' => $o['number'], 'from' => $o['status'], 'to' => $status]);
    } elseif ($note !== (string) $o['admin_note']) {
        Auth::audit('note', 'order', $id, ['number' => $o['number']]);
    }
    json_out(['ok' => true, 'order' => order($id)]);
}
Admin::fail('action');
