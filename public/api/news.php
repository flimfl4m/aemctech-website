<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

allow_methods('GET', 'HEAD');
if (!isset($_GET['slug'])) {
    json_out(News::listPayload());
}
$slug = is_string($_GET['slug']) ? $_GET['slug'] : '';
if (!valid_slug($slug, 120)) {
    json_out(['ok' => false, 'error' => 'bad_slug'], 400);
}
$post = News::publicPost($slug);
if ($post !== null) {
    json_out(News::postPayload($post));
}
$to = Catalog::redirect('post', $slug);
$to !== null ? json_out(['redirect' => $to]) : json_out(['ok' => false, 'error' => 'not_found'], 404);
