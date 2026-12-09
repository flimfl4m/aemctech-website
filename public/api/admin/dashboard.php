<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

allow_methods('GET');
Auth::begin();
Auth::need();
$months = (int) setting('enquiry_retention_months', '24');
if ($months > 0) {
    q('DELETE FROM enquiries WHERE created_at < ?', [gmdate('Y-m-d H:i:s', strtotime("-$months months"))]);
}
q('DELETE FROM audit_log WHERE created_at < ?', [gmdate('Y-m-d H:i:s', strtotime('-24 months'))]);
$count = static fn (string $sql): int => (int) q("SELECT COUNT(*) FROM $sql")->fetchColumn();
$bytes = static function (string $v): int {
    return (int) $v * (['k' => 1024, 'm' => 1048576, 'g' => 1073741824][strtolower(substr(trim($v), -1))] ?? 1);
};
json_out([
    'ok' => true,
    'orders' => ['new' => $count("orders WHERE status = 'new'"), 'latest' => q('SELECT id, number, status, name, subtotal_cents, created_at FROM orders ORDER BY id DESC LIMIT 5')->fetchAll()],
    'enquiries' => ['new' => $count("enquiries WHERE status = 'new'"), 'latest' => q("SELECT id, form, status, name, topic, product_name, created_at FROM enquiries WHERE status <> 'spam' ORDER BY id DESC LIMIT 5")->fetchAll()],
    'products' => ['published' => $count("products WHERE status = 'published' AND deleted_at IS NULL"), 'draft' => $count("products WHERE status = 'draft' AND deleted_at IS NULL"), 'trash' => $count('products WHERE deleted_at IS NOT NULL')],
    'posts' => ['published' => $count("posts WHERE status = 'published' AND deleted_at IS NULL"), 'draft' => $count("posts WHERE status = 'draft' AND deleted_at IS NULL"), 'trash' => $count('posts WHERE deleted_at IS NOT NULL')],
    'publisher' => Publisher::status(),
    'gd' => extension_loaded('gd'),
    'uploadLimit' => min(array_filter([$bytes((string) ini_get('upload_max_filesize')), $bytes((string) ini_get('post_max_size'))]) ?: [0]),
    'php' => PHP_VERSION,
]);
