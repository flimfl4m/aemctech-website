<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

allow_methods('GET', 'HEAD');
$etag = '"' . substr(sha1(setting('content_revision', '1') . '|' . (Publisher::build()['id'] ?? 'dev')), 0, 20) . '"';
header('Cache-Control: no-cache');
header('ETag: ' . $etag);
if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
    http_response_code(304);
    exit;
}
json_out(Catalog::payload(), 200, false);
