<?php
declare(strict_types=1);
define('SKIP_SYNC', true);
require __DIR__ . '/bootstrap.php';

allow_methods('GET');
Publisher::trySync();
json_out(['ok' => true, 'build' => Publisher::publishedBuild()]);
