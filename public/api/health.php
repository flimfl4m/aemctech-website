<?php
declare(strict_types=1);
define('SKIP_SYNC', true);
require __DIR__ . '/bootstrap.php';

allow_methods('GET', 'HEAD');
$ok = false;
try {
    $ok = (int) db()->query('SELECT 1')->fetchColumn() === 1;
} catch (Throwable $e) {
    error_log('[health] ' . $e->getMessage());
}
if ($ok) {
    Publisher::trySync(isset($_GET['deploy-check']));
}
json_out(['ok' => $ok, 'php' => PHP_VERSION, 'db' => $ok], $ok ? 200 : 500);
