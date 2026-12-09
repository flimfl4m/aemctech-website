<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

allow_methods('GET', 'HEAD');
$slug = is_string($_GET['slug'] ?? null) ? $_GET['slug'] : '';
if (!valid_slug($slug)) {
    json_out(['ok' => false, 'error' => 'bad_slug'], 400);
}
$p = Catalog::publicProduct($slug);
if ($p !== null) {
    json_out(Catalog::productPayload($p));
}
$to = Catalog::redirect('product', $slug);
$to !== null ? json_out(['redirect' => $to]) : json_out(['ok' => false, 'error' => 'not_found'], 404);
