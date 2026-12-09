<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
$me = Auth::need();

function enquiry(int $id): array
{
    $r = Admin::row('enquiries', $id);
    unset($r['ip_hash'], $r['user_agent']);
    $r['topic_label'] = Forms::TOPICS[$r['topic']] ?? '';
    return $r;
}

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        json_out(['ok' => true, 'enquiry' => enquiry(Admin::int($_GET['id']))]);
    }
    $s = Admin::param('status');
    $where = [in_array($s, ['new', 'handled', 'spam'], true) ? "status = '$s'" : "status <> 'spam'"];
    $args = [];
    if (in_array($f = Admin::param('form'), ['contact', 'quote'], true)) {
        $where[] = 'form = ?';
        $args[] = $f;
    }
    if (($s = Admin::param('q')) !== '') {
        $where[] = '(name LIKE ? OR email LIKE ? OR message LIKE ? OR product_name LIKE ?)';
        array_push($args, ...array_fill(0, 4, Admin::like($s)));
    }
    $from = 'enquiries WHERE ' . implode(' AND ', $where);
    if (Admin::param('csv') === '1') {
        Auth::audit('export', 'enquiry');
        Admin::csv('enquiries', ['Date (UTC)', 'Form', 'Status', 'Name', 'Email', 'Phone', 'Question type', 'Product', 'Message', 'Page'], q("SELECT created_at, form, status, name, email, phone, topic, product_name, message, page_path FROM $from ORDER BY id DESC", $args)->fetchAll(PDO::FETCH_NUM));
    }
    json_out(Admin::page('id, form, status, name, email, topic, product_name, mail_sent, created_at, LEFT(message, 140) AS start', $from, $args, 'id DESC'));
}
$in = read_input();
$r = Admin::row('enquiries', Admin::int($in['id'] ?? 0));
$id = (int) $r['id'];
switch ($in['action'] ?? '') {
    case 'update':
        $err = [];
        $note = Forms::text($in, 'admin_note', $err, 0, 5000, true);
        $status = in_array($in['status'] ?? '', ['new', 'handled', 'spam'], true) ? $in['status'] : $err['status'] = 'invalid';
        Admin::errors($err);
        q('UPDATE enquiries SET status = ?, admin_note = ?, handled_by = ?, handled_at = ? WHERE id = ?', [$status, $note, $me['user_id'], $status === 'new' ? null : ($r['handled_at'] ?? Auth::at(0)), $id]);
        if ($status !== $r['status']) {
            Auth::audit('status', 'enquiry', $id, ['from' => $r['status'], 'to' => $status]);
        }
        json_out(['ok' => true, 'enquiry' => enquiry($id)]);
        // no break: it exits
    case 'delete':
        q('DELETE FROM enquiries WHERE id = ?', [$id]);
        Auth::audit('delete', 'enquiry', $id);
        json_out(['ok' => true]);
}
Admin::fail('action');
