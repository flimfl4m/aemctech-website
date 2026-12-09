<?php
declare(strict_types=1);

final class News
{
    public static function published(): array
    {
        return q("SELECT * FROM posts WHERE status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC, id DESC")->fetchAll();
    }

    public static function publicPost(string $slug): ?array
    {
        return q("SELECT * FROM posts WHERE slug = ? AND status = 'published' AND deleted_at IS NULL", [$slug])->fetch() ?: null;
    }

    /** The cover in the shape of a product image. */
    public static function cover(array $p): ?array
    {
        return $p['cover_base'] === '' ? null : ['path_base' => $p['cover_base'], 'ext' => $p['cover_ext'], 'widths' => $p['cover_widths'], 'width' => $p['cover_width'], 'height' => $p['cover_height'], 'alt' => $p['cover_alt'], 'plate' => '#ffffff'];
    }

    public static function date(array $p): string
    {
        return (new DateTimeImmutable($p['published_at'] ?? 'now', new DateTimeZone('UTC')))->format('F j, Y');
    }

    public static function iso(array $p): string
    {
        return substr((string) $p['published_at'], 0, 10);
    }

    public static function listPayload(): array
    {
        $posts = self::published();
        $latest = array_map(static function (array $p): array {
            $c = self::cover($p);
            return ['slug' => $p['slug'], 'title' => $p['title'], 'date' => self::date($p), 'iso' => self::iso($p), 'excerpt' => $p['excerpt'], 'image' => $c ? ['src' => Render::src($c, 480), 'srcset' => Render::srcset($c), 'alt' => $c['alt'], 'width' => (int) $c['width'], 'height' => (int) $c['height']] : null];
        }, array_slice($posts, 0, 3));
        return ['latest' => $latest, 'count' => count($posts), 'listHtml' => Render::postList($posts)];
    }

    public static function postPayload(array $p): array
    {
        return ['slug' => $p['slug'], 'title' => $p['title'], 'date' => self::date($p), 'iso' => self::iso($p), 'excerpt' => $p['excerpt'], 'video' => $p['video_url'], 'head' => Render::postHead($p), 'coverHtml' => Render::postCover($p), 'bodyHtml' => Render::postBody($p)];
    }
}
