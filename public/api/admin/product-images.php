<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

allow_methods('POST');
Auth::begin();
Auth::need();
$in = isset($_FILES['file']) || $_POST ? $_POST : read_input();
$action = $in['action'] ?? '';

function images(int $product): array
{
    q('UPDATE products SET revision = revision + 1 WHERE id = ?', [$product]);
    $pub = Publisher::afterChange();
    $rows = q('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order, id', [$product])->fetchAll();
    foreach ($rows as &$i) {
        $i['thumb'] = Render::src($i, 480);
    }
    return ['ok' => true, 'publish' => $pub, 'images' => $rows, 'revision' => (int) q('SELECT revision FROM products WHERE id = ?', [$product])->fetchColumn()];
}

if ($action === 'upload' || ($action === '' && !$in)) {
    $tmp = Admin::upload('file', Images::MAX_BYTES);
    $p = Admin::row('products', Admin::int($in['product_id'] ?? 0));
    $id = (int) $p['id'];
    if ((int) q('SELECT COUNT(*) FROM product_images WHERE product_id = ?', [$id])->fetchColumn() >= 30) {
        Admin::fail('too_many', 409);
    }
    $i = Images::store($tmp, "products/$id");
    $next = (int) q('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM product_images WHERE product_id = ?', [$id])->fetchColumn();
    q("INSERT INTO product_images (product_id, path_base, ext, widths, width, height, plate, alt, sort_order, is_primary, origin) VALUES (?,?,?,?,?,?,?,?,?,?,'upload')", [$id, $i['path_base'], $i['ext'], $i['widths'], $i['width'], $i['height'], $i['plate'], Forms::line($in['alt'] ?? '', 255) ?: $p['name'], $next, $next === 1 ? 1 : 0]);
    Auth::audit('image_add', 'product', $id, ['file' => $i['path_base']]);
    json_out(images($id));
}
if ($action === 'reorder') {
    $id = (int) Admin::row('products', Admin::int($in['product_id'] ?? 0))['id'];
    foreach (Admin::ids($in['ids'] ?? null) as $n => $img) {
        q('UPDATE product_images SET sort_order = ?, is_primary = ? WHERE id = ? AND product_id = ?', [$n + 1, $n === 0 ? 1 : 0, $img, $id]);
    }
    json_out(images($id));
}
$i = Admin::row('product_images', Admin::int($in['id'] ?? 0));
$id = (int) $i['product_id'];
switch ($action) {
    case 'alt':
        q('UPDATE product_images SET alt = ? WHERE id = ?', [Forms::line($in['alt'] ?? '', 255), $i['id']]);
        json_out(images($id));
        // no break: it exits
    case 'primary':
        q('UPDATE product_images SET is_primary = (id = ?) WHERE product_id = ?', [$i['id'], $id]);
        json_out(images($id));
        // no break: it exits
    case 'delete':
        q('DELETE FROM product_images WHERE id = ?', [$i['id']]);
        Images::drop($i['path_base']);
        if ($i['is_primary']) {
            q('UPDATE product_images SET is_primary = 1 WHERE product_id = ? ORDER BY sort_order, id LIMIT 1', [$id]);
        }
        Auth::audit('image_delete', 'product', $id, ['file' => $i['path_base']]);
        json_out(images($id));
}
Admin::fail('action');
