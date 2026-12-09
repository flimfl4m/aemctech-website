<?php
// Writes database pages as static HTML from the build's templates.
declare(strict_types=1);

final class Publisher
{
    private const FIXED = ['products/index.html', 'news/index.html', 'sitemap-products.xml', 'sitemap-news.xml'];

    public static function build(): ?array
    {
        static $b = false;
        if ($b === false) {
            $f = PRIVATE_DIR . '/build.json';
            $b = is_file($f) ? decode((string) file_get_contents($f)) : null;
        }
        return $b ?: null;
    }

    private static function state(): array
    {
        $f = PRIVATE_DIR . '/state/published.json';
        return (is_file($f) ? decode((string) file_get_contents($f)) : []) + ['build' => '', 'files' => [], 'at' => null, 'error' => null];
    }

    public static function publishedBuild(): string
    {
        return (string) self::state()['build'];
    }

    /** Called by every API request: republishes when a new build has landed. Never breaks the request. */
    public static function trySync(bool $force = false): void
    {
        try {
            $b = self::build();
            if ($b && ($force || self::publishedBuild() !== $b['id'])) {
                self::run(false);
            }
        } catch (Throwable $e) {
            error_log('[publisher] ' . $e->getMessage());
        }
    }

    /** After an admin change. Returns null, or why nothing could be written. */
    public static function afterChange(): ?string
    {
        Catalog::bump();
        try {
            return self::run(true);
        } catch (Throwable $e) {
            error_log('[publisher] ' . $e->getMessage());
            return 'error';
        }
    }

    public static function status(): array
    {
        $s = self::state();
        $b = self::build();
        return ['build' => $b['id'] ?? null, 'published' => $s['build'] ?: null, 'at' => $s['at'], 'files' => count($s['files']), 'available' => $b !== null && is_writable(site_root()) && self::stateDir() !== null, 'error' => $s['error']];
    }

    public static function stateDir(): ?string
    {
        $d = PRIVATE_DIR . '/state';
        if (!is_dir($d) && !@mkdir($d, 0755, true)) {
            return null;
        }
        if (!is_file("$d/.htaccess")) {
            @file_put_contents("$d/.htaccess", "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n");
        }
        return is_writable($d) ? $d : null;
    }

    public static function reserved(string $slug): bool
    {
        return in_array($slug, self::build()['reserved'] ?? decode((string) @file_get_contents(PRIVATE_DIR . '/reserved.json')), true);
    }

    private static function run(bool $wait): ?string
    {
        $b = self::build();
        if (!$b) {
            return 'no_build';
        }
        $dir = self::stateDir();
        if ($dir === null || !is_writable(site_root())) {
            static $logged = false;
            if (!$logged && !is_file(PRIVATE_DIR . '/state/.not-writable')) {
                error_log('[publisher] the site folder is not writable: static publishing is off');
                @touch(PRIVATE_DIR . '/state/.not-writable');
                $logged = true;
            }
            return 'not_writable';
        }
        $lock = fopen("$dir/publish.lock", 'c');
        if (!$lock || !flock($lock, $wait ? LOCK_EX : LOCK_EX | LOCK_NB)) {
            return 'busy';
        }
        try {
            $t = [];
            // A half-uploaded build must not be published: every template has to match its hash.
            foreach ($b['templates'] as $name => $sha) {
                $html = (string) @file_get_contents(PRIVATE_DIR . "/templates/$name");
                if (sha1($html) !== $sha) {
                    return 'half_build';
                }
                $t[$name] = $html;
            }
            $want = self::pages($t);
            $old = self::state()['files'];
            $root = site_root();
            $files = [];
            foreach ($want as $path => $html) {
                if (!self::mayWrite($root, $path, $old)) {
                    error_log("[publisher] refused $path");
                    continue;
                }
                if ((string) @file_get_contents("$root/$path") !== $html && !self::write("$root/$path", $html)) {
                    throw new RuntimeException("cannot write $path");
                }
                $files[] = $path;
            }
            foreach (array_diff($old, $files, self::FIXED) as $gone) {
                if (self::safePath((string) $gone)) {
                    @unlink("$root/$gone");
                    @rmdir(dirname("$root/$gone"));
                }
            }
            self::write("$dir/published.json", (string) json_encode(['build' => $b['id'], 'files' => $files, 'at' => gmdate('c'), 'error' => null], JSON_UNESCAPED_SLASHES));
            return null;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    private static function safePath(string $path): bool
    {
        return preg_match('#^(?:product/)?[a-z0-9][a-z0-9-]*/index\.html\z#', $path) === 1 || in_array($path, self::FIXED, true);
    }

    private static function mayWrite(string $root, string $path, array $old): bool
    {
        if (in_array($path, self::FIXED, true)) {
            return true;
        }
        if (!self::safePath($path)) {
            return false;
        }
        $slug = basename(dirname($path));
        if ($slug === 'x-template' || (!str_starts_with($path, 'product/') && self::reserved($slug))) {
            return false;
        }
        // Never over a file the publisher did not write.
        return in_array($path, $old, true) || !is_file("$root/$path") || str_contains((string) file_get_contents("$root/$path", false, null, 0, 400), 'data-render="published"');
    }

    private static function write(string $file, string $content): bool
    {
        $dir = dirname($file);
        if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
            return false;
        }
        $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (@file_put_contents($tmp, $content) !== strlen($content) || !@rename($tmp, $file)) {
            @unlink($tmp);
            return false;
        }
        @chmod($file, 0644);
        return true;
    }

    /** strtr never rescans what it inserts, so content cannot smuggle in a token or a slot. */
    private static function fill(string $html, string $path, array $head, array $data, array $tokens): string
    {
        return strtr($html, $tokens + ['%%PAGE_PATH%%' => e($path), '<!--slot:head-->' => Render::headHtml($head), '<!--slot:data-->' => '<script type="application/json" id="page-data">' . Render::script(self::lean($data)) . '</script>']);
    }

    /** The rendered HTML is already in the page: the browser reads it from there. */
    private static function lean(array $data): array
    {
        unset($data['html'], $data['docsHtml'], $data['listHtml'], $data['bodyHtml'], $data['coverHtml'], $data['detailsHtml'], $data['buyHtml'], $data['highlightsHtml'], $data['mediaHtml']);
        if (isset($data['categories'])) {
            foreach ($data['categories'] as &$c) {
                unset($c['cardsHtml']);
            }
        }
        unset($data['head']['ld'], $data['head']['preload']);
        return $data;
    }

    /** @return array<string, string> path => content, for everything that should exist */
    public static function pages(array $t): array
    {
        $out = [];
        $urls = [];
        $cat = Catalog::payload();
        $out['products/index.html'] = self::fill($t['products.html'], '/products/', Render::productsHead(), $cat, ['<!--slot:catalog-->' => $cat['html'], '<!--slot:docs-->' => $cat['docsHtml']]);
        $all = Catalog::load("p.status = 'published' AND p.deleted_at IS NULL");
        Catalog::poolRelated($all);
        foreach ($all as $p) {
            $d = Catalog::productPayload($p);
            $path = '/product/' . $p['slug'] . '/';
            $out['product/' . $p['slug'] . '/index.html'] = self::fill($t['product.html'], $path, $d['head'], $d, [
                '/product/x-template/' => $path, '%%NAME%%' => e($p['name']), '%%SUMMARY%%' => e(Render::nb($p['summary'])), '%%CATEGORY%%' => e($p['category_name']), '%%CATEGORY_SLUG%%' => e($p['category_slug']), '%%SKU%%' => e($p['sku']), '%%SLUG%%' => e($p['slug']), '%%SIZE%%' => $d['size'],
                '<!--slot:media-->' => $d['mediaHtml'], '<!--slot:highlights-->' => $d['highlightsHtml'], '<!--slot:buy-->' => $d['buyHtml'], '<!--slot:details-->' => $d['detailsHtml'],
            ]);
            $urls[] = [$path, substr((string) $p['updated_at'], 0, 10)];
        }
        Catalog::poolRelated(null);
        $out['sitemap-products.xml'] = self::sitemap(array_merge([['/products/', null]], $urls));
        $list = News::listPayload();
        $out['news/index.html'] = self::fill($t['news.html'], '/news/', Render::newsHead(), $list, ['<!--slot:list-->' => $list['listHtml']]);
        $urls = [['/news/', null]];
        foreach (News::published() as $p) {
            if (self::reserved($p['slug'])) {
                continue;
            }
            $d = News::postPayload($p);
            $path = '/' . $p['slug'] . '/';
            $out[$p['slug'] . '/index.html'] = self::fill($t['post.html'], $path, $d['head'], $d, ['/x-template/' => $path, '%%TITLE%%' => e($p['title']), '%%DATE%%' => e($d['date']), '%%DATE_ISO%%' => e($d['iso']), '%%SLUG%%' => e($p['slug']), '<!--slot:cover-->' => $d['coverHtml'], '<!--slot:body-->' => $d['bodyHtml']]);
            $urls[] = [$path, substr((string) $p['updated_at'], 0, 10)];
        }
        $out['sitemap-news.xml'] = self::sitemap($urls);
        return $out;
    }

    private static function sitemap(array $urls): string
    {
        $x = '';
        foreach ($urls as [$path, $mod]) {
            $x .= '  <url><loc>https://aemctech.com' . e($path) . '</loc>' . ($mod ? "<lastmod>$mod</lastmod>" : '') . "</url>\n";
        }
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n$x</urlset>\n";
    }
}
