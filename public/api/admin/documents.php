<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

const KINDS = ['datasheet', 'manual', 'catalog', 'other'];

/** Documents of one product, one line, or the whole site. */
function documents(?int $product, ?int $category): array
{
    return $product ? q('SELECT * FROM documents WHERE product_id = ? ORDER BY sort_order, id', [$product])->fetchAll() : Catalog::documents($category);
}

if (Auth::begin() === 'GET') {
    Auth::need();
    json_out(['ok' => true, 'rows' => documents(Admin::int(Admin::param('product_id')) ?: null, Admin::int(Admin::param('category_id')) ?: null)]);
}
Auth::need();
$in = isset($_FILES['file']) || $_POST ? $_POST : read_input();
$action = $in['action'] ?? '';
if ($action === 'upload' || ($action === '' && !$in)) {
    $tmp = Admin::upload('file', 25 * 1024 * 1024);
    $err = [];
    $title = Forms::text($in, 'title', $err, 2, 150, false);
    Admin::errors($err);
    $product = Admin::int($in['product_id'] ?? 0) ?: null;
    $category = $product ? null : (Admin::int($in['category_id'] ?? 0) ?: null);
    if ($product) {
        Admin::row('products', $product);
    } elseif ($category) {
        Admin::row('categories', $category);
    }
    [$path, $bytes] = Admin::storePdf($tmp, $title);
    q('INSERT INTO documents (product_id, category_id, title, kind, file_path, file_bytes, sort_order) VALUES (?,?,?,?,?,?,?)', [$product, $category, $title, in_array($in['kind'] ?? '', KINDS, true) ? $in['kind'] : 'datasheet', $path, $bytes, time() % 1000000000]);
    Auth::audit('document_add', $product ? 'product' : 'category', $product ?? $category, ['title' => $title]);
    Admin::published(['rows' => documents($product, $category)]);
}
$d = Admin::row('documents', Admin::int($in['id'] ?? 0));
$of = [$d['product_id'] === null ? null : (int) $d['product_id'], $d['category_id'] === null ? null : (int) $d['category_id']];
switch ($action) {
    case 'update':
        $err = [];
        $title = Forms::text($in, 'title', $err, 2, 150, false);
        Admin::errors($err);
        q('UPDATE documents SET title = ?, kind = ? WHERE id = ?', [$title, in_array($in['kind'] ?? '', KINDS, true) ? $in['kind'] : $d['kind'], $d['id']]);
        Admin::published(['rows' => documents(...$of)]);
        // no break: it exits
    case 'delete':
        q('DELETE FROM documents WHERE id = ?', [$d['id']]);
        Admin::dropPdf($d['file_path']);
        Auth::audit('document_delete', $of[0] ? 'product' : 'category', $of[0] ?? $of[1], ['title' => $d['title']]);
        Admin::published(['rows' => documents(...$of)]);
}
Admin::fail('action');
