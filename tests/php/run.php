<?php
// Run in the harness by `npm run check:php`: Markdown against the shared fixtures, money, and the publisher's templates. No database.
declare(strict_types=1);
error_reporting(E_ALL);
set_error_handler(static function (int $n, string $m, string $f, int $l): bool { throw new ErrorException($m, 0, $n, $f, $l); });
$root = dirname(__DIR__, 2);
define('PRIVATE_DIR', "$root/dist/private");
require "$root/public/private/lib/core.php";
$n = $bad = 0;
$same = static function (mixed $got, mixed $want, string $what) use (&$n, &$bad): void {
    $n++;
    if ($got !== $want) {
        $bad++;
        echo "FAIL $what\n  got  " . var_export($got, true) . "\n  want " . var_export($want, true) . "\n";
    }
};

foreach (json_decode((string) file_get_contents("$root/tests/fixtures/markdown.json"), true, 16, JSON_THROW_ON_ERROR) as $i => $f) {
    $same($f['profile'] === 'news' ? Markdown::news($f['md']) : Markdown::product($f['md']), $f['html'], "markdown $i");
}
foreach ([[59900, '$599.00'], [249900, '$2,499.00'], [799900, '$7,999.00'], [5, '$0.05'], [123456789, '$1,234,567.89']] as [$c, $t]) {
    $same(money($c), $t, "money $c");
}
$same(e('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&apos;&amp;', 'e()');
foreach ([['640-mini', true], ['', false], ['-x', false], ['A', false], ['a/b', false], ['..', false]] as [$s, $v]) {
    $same(valid_slug($s), $v, "slug '$s'");
}
// The plate column tells three kinds of picture apart; anything unknown is treated as white.
foreach ([['none', 'cut'], ['#ffffff', 'white'], ['#ecf0f3', 'photo'], ['#fefefe', 'photo'], ['', 'white'], ['red;}', 'white'], [null, 'white']] as [$p, $k]) {
    $same(Render::kind(['plate' => $p]), $k, 'kind of ' . var_export($p, true));
}
$same(Render::kind([]), 'white', 'kind of a picture without a plate');
// The templates in dist/ are the ones build.json describes, and reserved names are refused.
$build = Publisher::build();
$same(is_array($build) && strlen($build['id'] ?? '') === 40, true, 'build.json');
foreach ($build['templates'] ?? [] as $t => $sha) {
    $html = (string) file_get_contents(PRIVATE_DIR . "/templates/$t");
    $same(sha1($html), $sha, "template $t");
    // A part is a piece of a page; the rest are whole pages.
    $same(str_contains($html, 'data-render="published"'), !str_starts_with($t, 'part-'), "template $t says how it was rendered");
}
foreach (['api', 'private', 'about-us', 'admin', 'shop'] as $s) {
    $same(Publisher::reserved($s), true, "reserved $s");
}
$same(Publisher::reserved('a-new-post'), false, 'a free name');
// A series code over two variants is one heading across both columns; an empty heading is never joined.
$table = Render::details(['schematic' => 'none', 'description_md' => '', 'specs' => [], 'spec_tables' => [['title' => 'T', 'head' => ['Series', 'A', 'A', 'B', '', ''], 'rows' => []]], 'fov_h' => null, 'fov_v' => null, 'video_url' => '', 'documents' => [], 'name' => 'X'], []);
$same((string) preg_replace('#^.*<thead><tr>(.*?)</tr></thead>.*$#s', '$1', $table), '<th scope="col">Series</th><th scope="col" colspan="2">A</th><th scope="col">B</th><th scope="col"></th><th scope="col"></th>', 'a heading over two columns');
// Products that share their photos: a card shows another of its own when its neighbor already shows the main one; the page's own photo is not shown again below it.
$pic = static fn (string $f, string $plate = 'none') => ['path_base' => "/assets/catalog/x/$f", 'ext' => 'webp', 'widths' => '[480]', 'width' => 480, 'height' => 480, 'alt' => $f, 'plate' => $plate];
$card = static fn (string $slug, array $images) => ['slug' => $slug, 'name' => $slug, 'summary' => 'A product of the test.', 'highlights' => [], 'price_cents' => null, 'sale_price_cents' => null, 'schematic' => 'thermal-core', 'images' => $images];
$shared = [$pic('front.aaaa'), $pic('rear.bbbb'), $pic('room.cccc', '#808080')];
$shown = static fn (string $html) => preg_match_all('#<img src="/assets/catalog/x/(\w+)\.#', $html, $m) ? $m[1] : [];
$same($shown(Render::cards([$card('a', $shared), $card('b', $shared), $card('c', [$pic('own.dddd')])])), ['front', 'rear', 'own'], 'neighbors with one photo');
$same($shown(Render::cards([$card('a', $shared), $card('b', $shared)], 'h3', $pic('front.aaaa'))), ['rear', 'front'], 'related cards below the same photo');
echo 'tests/php: ' . ($n - $bad) . " of $n passed\n";
exit($bad ? 1 : 0);
