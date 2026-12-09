<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
Auth::need(true);
if ($method === 'GET') {
    $from = 'newsletter_subscribers WHERE ' . (Admin::param('all') === '1' ? '1 = 1' : "status = 'subscribed'");
    $args = [];
    if (($s = Admin::param('q')) !== '') {
        $from .= ' AND email LIKE ?';
        $args[] = Admin::like($s);
    }
    if (Admin::param('csv') === '1') {
        Auth::audit('export', 'subscriber');
        Admin::csv('subscribers', ['Email', 'Status', 'Consent (UTC)'], q("SELECT email, status, consent_at FROM $from ORDER BY id", $args)->fetchAll(PDO::FETCH_NUM));
    }
    json_out(Admin::page('id, email, status, consent_at', $from, $args, 'id DESC'));
}
$in = read_input();
if (($in['action'] ?? '') === 'remove') {
    $r = Admin::row('newsletter_subscribers', Admin::int($in['id'] ?? 0));
    q('DELETE FROM newsletter_subscribers WHERE id = ?', [$r['id']]);
    Auth::audit('delete', 'subscriber', (int) $r['id']);
    json_out(['ok' => true]);
}
Admin::fail('action');
