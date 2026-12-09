<?php
// Helpers the admin endpoints share: lists, CSV, validation, uploaded files.
declare(strict_types=1);

final class Admin
{
    public const PAGE = 50;

    /** One page of a list. $from is everything after the column list, without ORDER BY. */
    public static function page(string $cols, string $from, array $args, string $order): array
    {
        $total = (int) q("SELECT COUNT(*) FROM $from", $args)->fetchColumn();
        $page = max(1, min((int) ($_GET['page'] ?? 1), max(1, (int) ceil($total / self::PAGE))));
        $rows = q("SELECT $cols FROM $from ORDER BY $order LIMIT " . self::PAGE . ' OFFSET ' . ($page - 1) * self::PAGE, $args)->fetchAll();
        return ['ok' => true, 'rows' => $rows, 'total' => $total, 'page' => $page, 'pages' => max(1, (int) ceil($total / self::PAGE))];
    }

    public static function param(string $name): string
    {
        return is_string($_GET[$name] ?? null) ? trim($_GET[$name]) : '';
    }

    public static function like(string $s): string
    {
        return '%' . addcslashes(mb_substr($s, 0, 100), '%_\\') . '%';
    }

    public static function int(mixed $v): int
    {
        return is_int($v) || (is_string($v) && preg_match('/^[0-9]{1,9}\z/', $v)) ? (int) $v : 0;
    }

    /** @return int[] */
    public static function ids(mixed $v): array
    {
        return is_array($v) ? array_values(array_unique(array_filter(array_map([self::class, 'int'], $v)))) : [];
    }

    /** @return never */
    public static function fail(string $error, int $status = 422, array $more = []): void
    {
        json_out(['ok' => false, 'error' => $error] + $more, $status);
    }

    public static function errors(array $err): void
    {
        if ($err) {
            json_out(['ok' => false, 'error' => 'invalid', 'errors' => $err], 422);
        }
    }

    public static function row(string $table, int $id): array
    {
        $r = $id ? q("SELECT * FROM $table WHERE id = ?", [$id])->fetch() : null;
        return $r ?: self::fail('not_found', 404);
    }

    /** Saves the change to the public site and answers. @return never */
    public static function published(array $more = []): void
    {
        json_out(['ok' => true, 'publish' => Publisher::afterChange()] + $more);
    }

    /** YouTube, Vimeo, or a file of this site. */
    public static function video(array $in, array &$err): string
    {
        $v = Forms::line($in['video_url'] ?? '', 255);
        if ($v !== '' && !preg_match('~^(?:https://(?:www\.)?youtube\.com/(?:watch\?v=|embed/)[\w-]{11}(?:[?&][\w=&-]*)?|https://youtu\.be/[\w-]{11}(?:\?[\w=&-]*)?|https://(?:www\.|player\.)?vimeo\.com/(?:video/)?[0-9]+(?:\?[\w=&-]*)?|/files/video/[A-Za-z0-9_-]+\.mp4)\z~', $v)) {
            $err['video_url'] = 'invalid';
        }
        return $v;
    }

    /** A free, well-formed slug for this row, or an error. */
    public static function slug(string $table, array $in, int $id, int $max, array &$err): string
    {
        $s = Forms::line($in['slug'] ?? '', 200);
        if (!valid_slug($s, $max)) {
            $err['slug'] = $s === '' ? 'required' : 'invalid';
        } elseif ($s === 'x-template' || ($table === 'posts' && Publisher::reserved($s))) {
            $err['slug'] = 'reserved';
        } elseif (q("SELECT 1 FROM $table WHERE slug = ? AND id <> ?", [$s, $id])->fetchColumn()) {
            $err['slug'] = 'taken';
        }
        return $s;
    }

    /** Keeps old addresses working after a published slug changes. */
    public static function moved(string $kind, int $id, string $old, string $new, bool $wasPublic): void
    {
        q('DELETE FROM slug_redirects WHERE kind = ? AND old_slug = ?', [$kind, $new]);
        if ($old !== $new && $wasPublic) {
            q('REPLACE INTO slug_redirects (kind, old_slug, target_id) VALUES (?,?,?)', [$kind, $old, $id]);
        }
    }

    /** A free slug based on another one. */
    public static function freeSlug(string $table, string $base, int $max): string
    {
        $base = rtrim(substr($base, 0, $max - 4), '-');
        for ($n = 2; ; $n++) {
            if (!q("SELECT 1 FROM $table WHERE slug = ?", ["$base-$n"])->fetchColumn()) {
                return "$base-$n";
            }
        }
    }

    /** Excel-friendly, with formula injection defused. @return never */
    public static function csv(string $name, array $head, iterable $rows): void
    {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . $name . '-' . gmdate('Y-m-d') . '.csv"');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, $head, ',', '"', '');
        foreach ($rows as $r) {
            fputcsv($out, array_map(static function ($v): string {
                $v = (string) $v;
                return $v !== '' && strpbrk($v[0], "=+-@\t\r") !== false ? "'" . $v : $v;
            }, array_values($r)), ',', '"', '');
        }
        exit;
    }

    // ---------------------------------------------------------------- uploaded files
    /** The uploaded file's temporary path, or a clear error. */
    public static function upload(string $field, int $max): string
    {
        $f = $_FILES[$field] ?? null;
        if (!is_array($f) || is_array($f['error'] ?? null)) {
            self::fail((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 1000 && !$_POST ? 'file_too_big' : 'no_file', 422);
        }
        if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE || (int) $f['size'] > $max) {
            self::fail('file_too_big');
        }
        if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name']) || (int) $f['size'] < 1) {
            self::fail('no_file');
        }
        return $f['tmp_name'];
    }

    /** Makes uploads/<sub>/ with an index.html stub in each new folder. */
    public static function uploadDir(string $sub): string
    {
        $dir = site_root();
        foreach (array_merge(['uploads'], explode('/', $sub)) as $part) {
            $dir .= "/$part";
            if (!is_dir($dir) && !@mkdir($dir, 0755) && !is_dir($dir)) {
                self::fail('not_writable', 500);
            }
            if (!is_file("$dir/index.html")) {
                @file_put_contents("$dir/index.html", '');
            }
        }
        return $dir;
    }

    public static function storePdf(string $tmp, string $title): array
    {
        if ((new finfo(FILEINFO_MIME_TYPE))->file($tmp) !== 'application/pdf' || file_get_contents($tmp, false, null, 0, 5) !== '%PDF-') {
            self::fail('not_pdf');
        }
        $slug = trim(substr((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($title)), 0, 60), '-') ?: 'document';
        $name = bin2hex(random_bytes(8)) . "-$slug.pdf";
        $dir = self::uploadDir('docs');
        if (!move_uploaded_file($tmp, "$dir/$name")) {
            self::fail('not_writable', 500);
        }
        @chmod("$dir/$name", 0644);
        return ["/uploads/docs/$name", (int) filesize("$dir/$name")];
    }

    /** Only files with names we generated are ever deleted, and only when nothing else uses them. */
    public static function dropPdf(string $path): void
    {
        if (preg_match('#^/uploads/docs/[0-9a-f]{16}-[a-z0-9-]+\.pdf\z#', $path) && !q('SELECT 1 FROM documents WHERE file_path = ?', [$path])->fetchColumn()) {
            @unlink(site_root() . $path);
        }
    }
}
