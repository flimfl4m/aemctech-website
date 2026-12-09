<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
$me = Auth::need();

/** Everything the editor needs. */
function editor(int $id): array
{
    $p = Catalog::load('p.id = ?', [$id])[0] ?? Admin::fail('not_found', 404);
    $p['related'] = array_map('intval', q('SELECT related_id FROM product_related WHERE product_id = ? ORDER BY sort_order', [$id])->fetchAll(PDO::FETCH_COLUMN));
    foreach ($p['images'] as &$i) {
        $i['thumb'] = Render::src($i, 480);
    }
    return $p;
}

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        json_out(['ok' => true, 'product' => editor(Admin::int($_GET['id']))]);
    }
    if (isset($_GET['names'])) {
        json_out(['ok' => true, 'rows' => q('SELECT id, name, slug, category_id FROM products WHERE deleted_at IS NULL ORDER BY name')->fetchAll()]);
    }
    $where = [Admin::param('trash') === '1' ? 'p.deleted_at IS NOT NULL' : 'p.deleted_at IS NULL'];
    $args = [];
    if (($s = Admin::param('q')) !== '') {
        $where[] = '(p.name LIKE ? OR p.sku LIKE ? OR p.slug LIKE ?)';
        array_push($args, Admin::like($s), Admin::like($s), Admin::like($s));
    }
    if ($c = Admin::int(Admin::param('category'))) {
        $where[] = 'p.category_id = ?';
        $args[] = $c;
    }
    if (in_array($s = Admin::param('status'), ['draft', 'published'], true)) {
        $where[] = 'p.status = ?';
        $args[] = $s;
    }
    if (Admin::param('priced') === '1') {
        $where[] = 'p.price_cents IS NOT NULL';
    }
    $out = Admin::page('p.id, p.slug, p.name, p.sku, p.status, p.price_cents, p.sale_price_cents, p.category_id, c.name AS category, p.sort_order, p.revision, p.deleted_at, p.updated_at', 'products p JOIN categories c ON c.id = p.category_id WHERE ' . implode(' AND ', $where), $args, 'c.sort_order, c.id, p.sort_order, p.id');
    foreach ($out['rows'] as &$r) {
        $i = q('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order, id LIMIT 1', [$r['id']])->fetch();
        $r['thumb'] = $i ? Render::src($i, 480) : null;
    }
    json_out($out);
}

$in = read_input(1048576);
$id = Admin::int($in['id'] ?? 0);

/** One validated product from the editor's form. */
function readProduct(array $in, int $id): array
{
    $err = [];
    $v = [
        'name' => Forms::text($in, 'name', $err, 2, 150, false),
        'slug' => Admin::slug('products', $in, $id, 81, $err),
        'sku' => Forms::text($in, 'sku', $err, 0, 60, false),
        'summary' => Forms::text($in, 'summary', $err, 1, 200, false),
        'description_md' => Forms::text($in, 'description_md', $err, 0, 50000, true),
        'category_id' => Admin::int($in['category_id'] ?? 0),
        'video_url' => Admin::video($in, $err),
    ];
    if (!q('SELECT 1 FROM categories WHERE id = ?', [$v['category_id']])->fetchColumn()) {
        $err['category_id'] = 'required';
    }
    $cut = static fn (mixed $x, int $n): string => Forms::line($x, $n);
    $list = static fn (mixed $x, int $n): array => is_array($x) ? array_slice(array_values($x), 0, $n) : [];
    $v['highlights'] = array_values(array_filter(array_map(static fn ($x) => $cut($x, 60), $list($in['highlights'] ?? null, 6)), static fn ($x) => $x !== ''));
    $v['specs'] = [];
    foreach ($list($in['specs'] ?? null, 30) as $g) {
        $rows = [];
        foreach ($list($g['rows'] ?? null, 60) as $r) {
            $row = ['label' => $cut($r['label'] ?? '', 80), 'value' => $cut($r['value'] ?? '', 400)];
            if (in_array($r['key'] ?? '', Catalog::SPEC_KEYS, true)) {
                $row['key'] = $r['key'];
            }
            if ($row['label'] !== '' && $row['value'] !== '') {
                $rows[] = $row;
            }
        }
        if ($rows) {
            $v['specs'][] = ['title' => $cut($g['title'] ?? '', 100) ?: 'Specifications', 'rows' => $rows];
        }
    }
    $v['spec_tables'] = [];
    foreach ($list($in['spec_tables'] ?? null, 10) as $t) {
        $head = array_map(static fn ($c) => $cut($c, 120), $list($t['head'] ?? null, 12));
        $rows = [];
        foreach ($list($t['rows'] ?? null, 100) as $r) {
            $r = array_map(static fn ($c) => $cut($c, 300), $list($r, 12));
            if (implode('', $r) !== '') {
                $rows[] = array_slice(array_pad($r, count($head), ''), 0, max(1, count($head)));
            }
        }
        if ($head && $rows) {
            $v['spec_tables'][] = ['title' => $cut($t['title'] ?? '', 120) ?: 'Table', 'head' => $head, 'rows' => $rows];
        }
    }
    foreach (['price_cents', 'sale_price_cents'] as $k) {
        $x = $in[$k] ?? null;
        $v[$k] = $x === null || $x === '' ? null : Admin::int($x);
        if ($v[$k] !== null && ($v[$k] < 1 || $v[$k] > 100000000)) {
            $err[$k] = 'invalid';
        }
    }
    if ($v['sale_price_cents'] !== null && ($v['price_cents'] === null || $v['sale_price_cents'] >= $v['price_cents'])) {
        $err['sale_price_cents'] = 'not_lower';
    }
    foreach (['fov_h', 'fov_v'] as $k) {
        $x = $in[$k] ?? null;
        $v[$k] = $x === null || $x === '' ? null : (is_numeric($x) ? round((float) $x, 2) : -1);
        if ($v[$k] !== null && ($v[$k] <= 0 || $v[$k] > 180)) {
            $err[$k] = 'invalid';
        }
    }
    if (($v['fov_h'] === null) !== ($v['fov_v'] === null)) {
        $err[$v['fov_h'] === null ? 'fov_h' : 'fov_v'] = 'required';
    }
    Admin::errors($err);
    foreach (['highlights', 'specs', 'spec_tables'] as $k) {
        $v[$k] = json_encode($v[$k], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    return $v;
}

switch ($in['action'] ?? '') {
    case 'save':
        $old = $id ? Admin::row('products', $id) : null;
        if ($old && $old['deleted_at'] !== null) {
            Admin::fail('in_trash', 409);
        }
        $v = readProduct($in, $id);
        $publish = !empty($in['publish']);
        $v['updated_by'] = $me['user_id'];
        $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($v)));
        db()->beginTransaction();
        if ($old) {
            $more = $publish ? ", status = 'published', published_at = COALESCE(published_at, NOW())" : '';
            $n = q("UPDATE products SET $set, revision = revision + 1$more WHERE id = ? AND revision = ?", [...array_values($v), $id, Admin::int($in['revision'] ?? 0)])->rowCount();
            if ($n !== 1) {
                db()->rollBack();
                Admin::fail('conflict', 409);
            }
            Admin::moved('product', $id, $old['slug'], $v['slug'], $old['published_at'] !== null);
        } else {
            $next = (int) q('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM products WHERE category_id = ?', [$v['category_id']])->fetchColumn();
            q("INSERT INTO products SET $set, created_by = ?, sort_order = ?, status = ?, published_at = " . ($publish ? 'NOW()' : 'NULL'), [...array_values($v), $me['user_id'], $next, $publish ? 'published' : 'draft']);
            $id = (int) db()->lastInsertId();
            Admin::moved('product', $id, $v['slug'], $v['slug'], false);
        }
        q('DELETE FROM product_related WHERE product_id = ?', [$id]);
        foreach (array_slice(Admin::ids($in['related'] ?? null), 0, 4) as $n => $r) {
            if ($r !== $id) {
                q('INSERT IGNORE INTO product_related (product_id, related_id, sort_order) SELECT ?, id, ? FROM products WHERE id = ?', [$id, $n, $r]);
            }
        }
        db()->commit();
        Auth::audit($old ? 'update' : 'create', 'product', $id, ['name' => $v['name'], 'price' => $v['price_cents'], 'sale' => $v['sale_price_cents']]);
        if ($publish && ($old['status'] ?? '') !== 'published') {
            Auth::audit('publish', 'product', $id, ['name' => $v['name']]);
        }
        $pub = Publisher::afterChange();
        json_out(['ok' => true, 'id' => $id, 'publish' => $pub, 'product' => editor($id)]);
        // no break: it exits
    case 'publish':
    case 'unpublish':
        $p = Admin::row('products', $id);
        if ($p['deleted_at'] !== null) {
            Admin::fail('in_trash', 409);
        }
        if ($in['action'] === 'publish') {
            q("UPDATE products SET status = 'published', published_at = COALESCE(published_at, NOW()), revision = revision + 1 WHERE id = ?", [$id]);
        } else {
            q("UPDATE products SET status = 'draft', revision = revision + 1 WHERE id = ?", [$id]);
        }
        Auth::audit($in['action'], 'product', $id, ['name' => $p['name']]);
        Admin::published();
        // no break: it exits
    case 'trash':
    case 'restore':
        $p = Admin::row('products', $id);
        q('UPDATE products SET deleted_at = ' . ($in['action'] === 'trash' ? 'NOW()' : 'NULL') . ', revision = revision + 1 WHERE id = ?', [$id]);
        Auth::audit($in['action'], 'product', $id, ['name' => $p['name']]);
        Admin::published();
        // no break: it exits
    case 'delete':
        Auth::owner();
        $p = Admin::row('products', $id);
        if ($p['deleted_at'] === null) {
            Admin::fail('not_in_trash', 409);
        }
        $images = q('SELECT path_base FROM product_images WHERE product_id = ?', [$id])->fetchAll(PDO::FETCH_COLUMN);
        $docs = q('SELECT file_path FROM documents WHERE product_id = ?', [$id])->fetchAll(PDO::FETCH_COLUMN);
        q('DELETE FROM products WHERE id = ?', [$id]);
        q("DELETE FROM slug_redirects WHERE kind = 'product' AND target_id = ?", [$id]);
        array_map([Images::class, 'drop'], $images);
        array_map([Admin::class, 'dropPdf'], $docs);
        Images::dropDir("products/$id");
        Auth::audit('delete', 'product', $id, ['name' => $p['name']]);
        Admin::published();
        // no break: it exits
    case 'duplicate':
        $p = Admin::row('products', $id);
        $slug = Admin::freeSlug('products', $p['slug'], 81);
        db()->beginTransaction();
        q("INSERT INTO products (slug, category_id, status, name, sku, summary, description_md, highlights, specs, spec_tables, price_cents, sale_price_cents, video_url, fov_h, fov_v, sort_order, created_by, updated_by)
            SELECT ?, category_id, 'draft', ?, sku, summary, description_md, highlights, specs, spec_tables, price_cents, sale_price_cents, video_url, fov_h, fov_v, sort_order + 1, ?, ? FROM products WHERE id = ?", [$slug, mb_substr($p['name'], 0, 143) . ' (copy)', $me['user_id'], $me['user_id'], $id]);
        $new = (int) db()->lastInsertId();
        q('INSERT INTO product_related (product_id, related_id, sort_order) SELECT ?, related_id, sort_order FROM product_related WHERE product_id = ?', [$new, $id]);
        foreach (q('SELECT * FROM product_images WHERE product_id = ?', [$id])->fetchAll() as $i) {
            q('INSERT INTO product_images (product_id, path_base, ext, widths, width, height, plate, alt, sort_order, is_primary, origin) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [$new, Images::copy($i['path_base'], "products/$new"), $i['ext'], $i['widths'], $i['width'], $i['height'], $i['plate'], $i['alt'], $i['sort_order'], $i['is_primary'], $i['origin']]);
        }
        q('INSERT INTO documents (product_id, title, kind, file_path, file_bytes, sort_order) SELECT ?, title, kind, file_path, file_bytes, sort_order FROM documents WHERE product_id = ?', [$new, $id]);
        db()->commit();
        Auth::audit('duplicate', 'product', $new, ['from' => $p['name']]);
        json_out(['ok' => true, 'id' => $new]);
        // no break: it exits
    case 'reorder':
        $c = Admin::int($in['category_id'] ?? 0);
        foreach (Admin::ids($in['ids'] ?? null) as $n => $pid) {
            q('UPDATE products SET sort_order = ? WHERE id = ? AND category_id = ?', [$n + 1, $pid, $c]);
        }
        Auth::audit('reorder', 'product', null, ['category' => $c]);
        Admin::published();
}
Admin::fail('action');
