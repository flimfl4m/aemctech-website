<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

if (Auth::begin() === 'GET') {
    Auth::need();
    $rows = q('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.deleted_at IS NULL) AS products, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.deleted_at IS NOT NULL) AS trashed FROM categories c ORDER BY c.sort_order, c.id')->fetchAll();
    json_out(['ok' => true, 'rows' => $rows]);
}
Auth::need();
$in = read_input();
$id = Admin::int($in['id'] ?? 0);
switch ($in['action'] ?? '') {
    case 'save':
        $old = $id ? Admin::row('categories', $id) : null;
        $err = [];
        $name = Forms::text($in, 'name', $err, 2, 120, false);
        $intro = Forms::text($in, 'intro_md', $err, 0, 5000, true);
        $more = Forms::text($in, 'more_md', $err, 0, 20000, true);
        $note = Forms::line($in['note_path'] ?? '', 190);
        if ($note !== '' && !preg_match('#^/[a-z0-9-]+/\z#', $note)) {
            $err['note_path'] = 'invalid';
        }
        $kind = in_array($in['schematic'] ?? '', Catalog::SCHEMATICS, true) ? $in['schematic'] : 'none';
        // The slug is the anchor on the Products page, so it never changes once made.
        $slug = $old ? $old['slug'] : Admin::slug('categories', $in, 0, 81, $err);
        Admin::errors($err);
        $args = [$name, $intro, $more, $note === '' ? null : $note, $kind, empty($in['is_visible']) ? 0 : 1];
        if ($old) {
            q('UPDATE categories SET name = ?, intro_md = ?, more_md = ?, note_path = ?, schematic = ?, is_visible = ? WHERE id = ?', [...$args, $id]);
        } else {
            q('INSERT INTO categories (name, intro_md, more_md, note_path, schematic, is_visible, slug, sort_order) SELECT ?,?,?,?,?,?,?, COALESCE(MAX(sort_order), 0) + 1 FROM categories', [...$args, $slug]);
            $id = (int) db()->lastInsertId();
        }
        Auth::audit($old ? 'update' : 'create', 'category', $id, ['name' => $name]);
        Admin::published(['id' => $id]);
        // no break: it exits
    case 'reorder':
        foreach (Admin::ids($in['ids'] ?? null) as $n => $cid) {
            q('UPDATE categories SET sort_order = ? WHERE id = ?', [$n + 1, $cid]);
        }
        Auth::audit('reorder', 'category');
        Admin::published();
        // no break: it exits
    case 'delete':
        $c = Admin::row('categories', $id);
        if (q('SELECT 1 FROM products WHERE category_id = ? LIMIT 1', [$id])->fetchColumn()) {
            Admin::fail('has_products', 409);
        }
        $docs = Catalog::documents($id);
        q('DELETE FROM categories WHERE id = ?', [$id]);
        foreach ($docs as $d) {
            Admin::dropPdf($d['file_path']);
        }
        Auth::audit('delete', 'category', $id, ['name' => $c['name']]);
        Admin::published();
}
Admin::fail('action');
