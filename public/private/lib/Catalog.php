<?php
// Reads the catalogue for the public site and shapes what the API returns and the publisher embeds.
declare(strict_types=1);

final class Catalog
{
    public const SPEC_KEYS = ['detector', 'pixel_pitch', 'spectral_range', 'lens', 'resolution', 'pixel_size', 'display_size', 'pixel_arrangement', 'interface', 'eye_relief', 'display', 'power', 'connectivity', 'dimensions', 'weight'];
    public const SCHEMATICS = ['none', 'thermal-core', 'monocular', 'oled', 'flcos', 'soc'];
    private const LIVE = "p.status = 'published' AND p.deleted_at IS NULL";

    public static function publicProduct(string $slug): ?array
    {
        return self::load('p.slug = ? AND ' . self::LIVE, [$slug])[0] ?? null;
    }

    /** @return array<int, array> products with their category, images and documents */
    public static function load(string $where, array $args = [], string $order = 'c.sort_order, c.id, p.sort_order, p.id'): array
    {
        $rows = q("SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.schematic, c.note_path FROM products p JOIN categories c ON c.id = p.category_id WHERE $where ORDER BY $order", $args)->fetchAll();
        if (!$rows) {
            return [];
        }
        $ids = array_map(static fn ($r) => (int) $r['id'], $rows);
        $in = implode(',', $ids);
        $images = $docs = [];
        foreach (q("SELECT * FROM product_images WHERE product_id IN ($in) ORDER BY is_primary DESC, sort_order, id")->fetchAll() as $i) {
            $images[(int) $i['product_id']][] = $i;
        }
        foreach (q("SELECT * FROM documents WHERE product_id IN ($in) ORDER BY sort_order, id")->fetchAll() as $d) {
            $docs[(int) $d['product_id']][] = $d;
        }
        foreach ($rows as &$r) {
            $id = $r['id'] = (int) $r['id'];
            foreach (['price_cents', 'sale_price_cents'] as $k) {
                $r[$k] = $r[$k] === null ? null : (int) $r[$k];
            }
            foreach (['highlights', 'specs', 'spec_tables'] as $k) {
                $r[$k] = decode($r[$k]);
            }
            $r['images'] = $images[$id] ?? [];
            $r['documents'] = $docs[$id] ?? [];
        }
        return $rows;
    }

    /** @var array<int, list<array>>|null every product's related ones, read once while the whole site is published */
    private static ?array $related = null;

    /** @param list<array> $all every published product */
    public static function poolRelated(?array $all): void
    {
        if ($all === null) {
            self::$related = null;
            return;
        }
        $by = array_column($all, null, 'id');
        self::$related = array_fill_keys(array_keys($by), []);
        foreach (q('SELECT product_id, related_id FROM product_related ORDER BY product_id, sort_order')->fetchAll() as $r) {
            if (isset($by[$r['product_id']], $by[$r['related_id']])) {
                self::$related[(int) $r['product_id']][] = $by[$r['related_id']];
            }
        }
        $shown = array_column(q('SELECT id FROM categories WHERE is_visible = 1')->fetchAll(), 'id');
        $pool = array_values(array_filter($all, static fn ($p) => in_array($p['category_id'], $shown)));
        foreach (self::$related as $id => $chosen) {
            self::$related[$id] = self::fill($id, $chosen, $pool);
        }
    }

    public static function related(int $id): array
    {
        if (isset(self::$related[$id])) {
            return self::$related[$id];
        }
        return self::fill($id, self::load('p.id IN (SELECT related_id FROM product_related WHERE product_id = ?) AND ' . self::LIVE, [$id], "(SELECT r.sort_order FROM product_related r WHERE r.related_id = p.id AND r.product_id = $id)"), self::load(self::LIVE . ' AND c.is_visible = 1'));
    }

    /** Four related products: those chosen in the admin first, then the product's own line from where it stands, then the other lines. */
    private static function fill(int $id, array $chosen, array $all): array
    {
        $at = (int) array_search($id, array_column($all, 'id'), true);
        $ring = array_merge(array_slice($all, $at), array_slice($all, 0, $at));
        $line = $ring[0]['category_id'] ?? null;
        $own = array_filter($ring, static fn ($p) => $p['category_id'] === $line);
        $out = array_column(array_merge($chosen, $own, $ring), null, 'id');
        unset($out[$id]);
        return array_slice(array_values($out), 0, 4);
    }

    public static function documents(?int $categoryId): array
    {
        return $categoryId === null
            ? q('SELECT * FROM documents WHERE product_id IS NULL AND category_id IS NULL ORDER BY sort_order, id')->fetchAll()
            : q('SELECT * FROM documents WHERE category_id = ? ORDER BY sort_order, id', [$categoryId])->fetchAll();
    }

    /** The new slug for an old one, if its product or post is still public. */
    public static function redirect(string $kind, string $slug): ?string
    {
        $table = $kind === 'post' ? 'posts' : 'products';
        $to = q("SELECT t.slug FROM slug_redirects r JOIN $table t ON t.id = r.target_id WHERE r.kind = ? AND r.old_slug = ? AND t.status = 'published' AND t.deleted_at IS NULL", [$kind, $slug])->fetchColumn();
        return $to === false ? null : (string) $to;
    }

    /** Visible lines that have products or documents, each with its published products. */
    public static function lines(): array
    {
        $by = [];
        foreach (self::load(self::LIVE . ' AND c.is_visible = 1') as $p) {
            $by[$p['category_slug']][] = $p;
        }
        $out = [];
        foreach (q('SELECT * FROM categories WHERE is_visible = 1 ORDER BY sort_order, id')->fetchAll() as $c) {
            $c['products'] = $by[$c['slug']] ?? [];
            $c['documents'] = self::documents((int) $c['id']);
            if ($c['products'] || $c['documents']) {
                $out[] = $c;
            }
        }
        return $out;
    }

    public static function unit(array $p): ?int
    {
        return $p['price_cents'] === null ? null : ($p['sale_price_cents'] ?? $p['price_cents']);
    }

    public static function payload(): array
    {
        $lines = self::lines();
        $cats = $prices = [];
        foreach ($lines as $c) {
            $cats[] = ['slug' => $c['slug'], 'name' => $c['name'], 'count' => count($c['products']), 'notePath' => $c['note_path'], 'schematic' => $c['schematic'], 'cardsHtml' => Render::cards($c['products'])];
            foreach ($c['products'] as $p) {
                if ($p['price_cents'] !== null) {
                    $prices[$p['slug']] = self::priceInfo($p);
                }
            }
        }
        // A priced product in a hidden line can still be in someone's cart.
        foreach (self::load(self::LIVE . ' AND c.is_visible = 0 AND p.price_cents IS NOT NULL') as $p) {
            $prices[$p['slug']] = self::priceInfo($p);
        }
        return ['revision' => (int) setting('content_revision', '1'), 'html' => Render::catalog($lines), 'docsHtml' => Render::docs(self::documents(null)), 'categories' => $cats, 'prices' => (object) $prices];
    }

    private static function priceInfo(array $p): array
    {
        return ['name' => $p['name'], 'price' => $p['price_cents'], 'salePrice' => $p['sale_price_cents'], 'image' => isset($p['images'][0]) ? Render::src($p['images'][0], 480) : null];
    }

    public static function productPayload(array $p): array
    {
        $images = array_map(static fn ($i) => ['src' => Render::src($i, 960), 'thumb' => Render::src($i, 480), 'srcset' => Render::srcset($i), 'width' => (int) $i['width'], 'height' => (int) $i['height'], 'alt' => $i['alt'], 'plate' => $i['plate']], $p['images']);
        return [
            'slug' => $p['slug'], 'name' => $p['name'], 'size' => ($p['images'] ? '' : 'is-bare set-dark ') . (mb_strlen($p['name']) > 80 ? 'is-long is-longer' : (mb_strlen($p['name']) > 30 ? 'is-long' : '')), 'sku' => $p['sku'], 'summary' => $p['summary'],
            'category' => ['slug' => $p['category_slug'], 'name' => $p['category_name'], 'schematic' => $p['schematic'], 'notePath' => $p['note_path']],
            'highlights' => $p['highlights'],
            'price' => $p['price_cents'], 'salePrice' => $p['sale_price_cents'],
            'images' => $images, 'specs' => $p['specs'],
            'fov' => $p['fov_h'] !== null && $p['fov_v'] !== null ? ['h' => (float) $p['fov_h'], 'v' => (float) $p['fov_v']] : null,
            'video' => $p['video_url'],
            'documents' => array_map(static fn ($d) => ['title' => $d['title'], 'href' => $d['file_path']], $p['documents']),
            'head' => Render::productHead($p),
            'mediaHtml' => Render::heroMedia($p), 'highlightsHtml' => Render::highlights($p), 'buyHtml' => Render::buy($p), 'detailsHtml' => Render::details($p, self::related($p['id'])),
        ];
    }

    public static function bump(): void
    {
        q("UPDATE settings SET value = value + 1 WHERE name = 'content_revision'");
    }
}
