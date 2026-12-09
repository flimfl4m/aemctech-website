<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
Auth::need();

function post(int $id): array
{
    $p = Admin::row('posts', $id);
    $c = News::cover($p);
    $p['thumb'] = $c ? Render::src($c, 480) : null;
    $p['date'] = substr((string) $p['published_at'], 0, 10);
    return $p;
}

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        json_out(['ok' => true, 'post' => post(Admin::int($_GET['id']))]);
    }
    $where = Admin::param('trash') === '1' ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL';
    $args = [];
    if (($s = Admin::param('q')) !== '') {
        $where .= ' AND title LIKE ?';
        $args[] = Admin::like($s);
    }
    json_out(Admin::page('id, slug, title, status, published_at, updated_at, deleted_at', "posts WHERE $where", $args, 'published_at IS NULL DESC, published_at DESC, id DESC'));
}

$in = isset($_FILES['file']) || $_POST ? $_POST : read_input(1048576);
$id = Admin::int($in['id'] ?? 0);
switch ($in['action'] ?? '') {
    case 'save':
        $old = $id ? Admin::row('posts', $id) : null;
        if ($old && $old['deleted_at'] !== null) {
            Admin::fail('in_trash', 409);
        }
        $err = [];
        $v = [
            'title' => Forms::text($in, 'title', $err, 2, 200, false),
            'slug' => Admin::slug('posts', $in, $id, 120, $err),
            'excerpt' => Forms::text($in, 'excerpt', $err, 0, 400, false),
            'description' => Forms::text($in, 'description', $err, 0, 255, false),
            'body_md' => Forms::text($in, 'body_md', $err, 1, 200000, true),
            'cover_alt' => Forms::text($in, 'cover_alt', $err, 0, 255, false),
            'video_url' => Admin::video($in, $err),
        ];
        $date = Forms::line($in['date'] ?? '', 10);
        $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
        if ($date !== '' && (!$d || $d->format('Y-m-d') !== $date || (int) $d->format('Y') < 2000)) {
            $err['date'] = 'invalid';
        }
        Admin::errors($err);
        $publish = !empty($in['publish']);
        $v['published_at'] = $date !== '' ? "$date 12:00:00" : ($publish || ($old && $old['status'] === 'published') ? Auth::at(0) : null);
        $set = implode(', ', array_map(static fn ($k) => "$k = ?", array_keys($v)));
        if ($old) {
            if (q("UPDATE posts SET $set, revision = revision + 1" . ($publish ? ", status = 'published'" : '') . ' WHERE id = ? AND revision = ?', [...array_values($v), $id, Admin::int($in['revision'] ?? 0)])->rowCount() !== 1) {
                Admin::fail('conflict', 409);
            }
            Admin::moved('post', $id, $old['slug'], $v['slug'], $old['status'] === 'published');
        } else {
            q("INSERT INTO posts SET $set, status = ?", [...array_values($v), $publish ? 'published' : 'draft']);
            $id = (int) db()->lastInsertId();
            Admin::moved('post', $id, $v['slug'], $v['slug'], false);
        }
        Auth::audit($old ? 'update' : 'create', 'post', $id, ['title' => $v['title']]);
        if ($publish && ($old['status'] ?? '') !== 'published') {
            Auth::audit('publish', 'post', $id, ['title' => $v['title']]);
        }
        $pub = Publisher::afterChange();
        json_out(['ok' => true, 'id' => $id, 'publish' => $pub, 'post' => post($id)]);
        // no break: it exits
    case 'cover':
        $tmp = Admin::upload('file', Images::MAX_BYTES);
        $p = Admin::row('posts', $id);
        $i = Images::store($tmp, "posts/$id");
        q("UPDATE posts SET cover_base = ?, cover_ext = ?, cover_widths = ?, cover_width = ?, cover_height = ?, cover_origin = 'upload', revision = revision + 1 WHERE id = ?", [$i['path_base'], $i['ext'], $i['widths'], $i['width'], $i['height'], $id]);
        Images::drop($p['cover_base']);
        Auth::audit('image_add', 'post', $id, ['file' => $i['path_base']]);
        $pub = Publisher::afterChange();
        json_out(['ok' => true, 'publish' => $pub, 'post' => post($id)]);
        // no break: it exits
    case 'cover_delete':
        $p = Admin::row('posts', $id);
        q("UPDATE posts SET cover_base = '', cover_widths = '[]', cover_width = 0, cover_height = 0, revision = revision + 1 WHERE id = ?", [$id]);
        Images::drop($p['cover_base']);
        $pub = Publisher::afterChange();
        json_out(['ok' => true, 'publish' => $pub, 'post' => post($id)]);
        // no break: it exits
    case 'publish':
    case 'unpublish':
        $p = Admin::row('posts', $id);
        if ($p['deleted_at'] !== null) {
            Admin::fail('in_trash', 409);
        }
        q($in['action'] === 'publish' ? "UPDATE posts SET status = 'published', published_at = COALESCE(published_at, NOW()), revision = revision + 1 WHERE id = ?" : "UPDATE posts SET status = 'draft', revision = revision + 1 WHERE id = ?", [$id]);
        Auth::audit($in['action'], 'post', $id, ['title' => $p['title']]);
        Admin::published();
        // no break: it exits
    case 'trash':
    case 'restore':
        $p = Admin::row('posts', $id);
        q('UPDATE posts SET deleted_at = ' . ($in['action'] === 'trash' ? 'NOW()' : 'NULL') . ', revision = revision + 1 WHERE id = ?', [$id]);
        Auth::audit($in['action'], 'post', $id, ['title' => $p['title']]);
        Admin::published();
        // no break: it exits
    case 'delete':
        Auth::owner();
        $p = Admin::row('posts', $id);
        if ($p['deleted_at'] === null) {
            Admin::fail('not_in_trash', 409);
        }
        q('DELETE FROM posts WHERE id = ?', [$id]);
        q("DELETE FROM slug_redirects WHERE kind = 'post' AND target_id = ?", [$id]);
        Images::drop($p['cover_base']);
        Images::dropDir("posts/$id");
        Auth::audit('delete', 'post', $id, ['title' => $p['title']]);
        Admin::published();
}
Admin::fail('action');
