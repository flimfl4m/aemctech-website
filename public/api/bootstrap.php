<?php
// Every endpoint starts here: errors to the log, config, database, shared code, then the publisher's cheap check.
declare(strict_types=1);

define('PRIVATE_DIR', dirname(__DIR__) . '/private');
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', PRIVATE_DIR . '/logs/php-error.log');
error_reporting(E_ALL);
mb_internal_encoding('UTF-8');

require PRIVATE_DIR . '/lib/core.php';

set_exception_handler(static function (Throwable $e): void {
    error_log('[api] ' . get_class($e) . ': ' . $e->getMessage() . ' in ' . basename($e->getFile()) . ':' . $e->getLine());
    if (!headers_sent()) {
        json_out(['ok' => false, 'error' => 'server'], 500);
    }
});

if (!defined('SKIP_SYNC')) {
    Publisher::trySync();
}
