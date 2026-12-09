<?php
// The one renderer for database content. Uses only the .pub-* classes of src/styles/published.css.
declare(strict_types=1);

final class Render
{
    private const SITE = 'https://aemctech.com';

    // ---------------------------------------------------------------- what the build hands over
    /** Markup that React rendered while building (src/components/Parts.tsx), so a published page shows at once what React will show. Empty in development. */
    private static function part(string $name, string $product = ''): string
    {
        static $got = [];
        $f = PRIVATE_DIR . "/templates/part-$name.html";
        return strtr($got[$name] ??= is_file($f) ? (string) file_get_contents($f) : '', ['%%NAME%%' => e($product)]);
    }

    /** A drawing with its labels, filled with the product's own rows: the first row of each key counts, as in rowsOf() in src/schematics/labels.ts. */
    private static function drawing(array $p): string
    {
        $row = [];
        foreach ($p['specs'] as $g) {
            foreach ($g['rows'] ?? [] as $r) {
                if (($r['key'] ?? '') !== '' && ($r['value'] ?? '') !== '') {
                    $row[$r['key']] ??= (string) $r['value'];
                }
            }
        }
        $html = self::part($p['schematic'] . ($p['schematic'] === 'thermal-core' && !isset($row['lens']) ? '-bare' : ''), $p['name']);
        // A run of tokens is one line of text: what the product does not say leaves no gap. The drawing itself shows one side of a pixel.
        $html = str_replace('%%pixel_side%% × %%pixel_rest%%', '%%pixel_size%%', $html);
        $html = (string) preg_replace_callback('/%%[a-z_]+%%(?: · %%[a-z_]+%%)*/', static function ($m) use ($row) {
            $of = static fn ($k) => $k === 'pixel_side' ? explode(' × ', $row['pixel_size'] ?? '')[0] : $row[$k] ?? '';
            preg_match_all('/%%([a-z_]+)%%/', $m[0], $k);
            return e(self::nb(implode(' · ', array_filter(array_map($of, $k[1]), static fn ($v) => $v !== ''))));
        }, $html);
        return str_replace('<em></em>', '', $html);
    }

    /** The same no-break spaces as nb() in src/components/Bits.tsx: a figure never parts from its unit or its sign. */
    public static function nb(string $s): string
    {
        $s = (string) preg_replace('/(?<=[\d×.″°]) (?=[×–x] ?\d|(?:mm|cm|µm|μm|g|kg|nm|Hz|fps|FPS|MP|mK|V|mW|W|GB|MB|ppi|PPI|nit|cd)\b)|(?<=[\d×°][×–x]|[\d×°] [×–x]) (?=\d)/u', "\u{a0}", $s);
        return str_replace(['Wi-Fi', 'two-year'], ["Wi\u{2011}Fi", "two\u{2011}year"], $s);
    }

    // ---------------------------------------------------------------- pictures
    public static function src(array $i, int $want): string
    {
        $pick = null;
        foreach (decode($i['widths']) as $w) {
            $pick = (int) $w;
            if ($pick >= $want) {
                break;
            }
        }
        return $i['path_base'] . '.' . $pick . '.' . $i['ext'];
    }

    public static function srcset(array $i): string
    {
        return implode(', ', array_map(static fn ($w) => $i['path_base'] . '.' . (int) $w . '.' . $i['ext'] . ' ' . (int) $w . 'w', decode($i['widths'])));
    }

    private static function img(array $i, string $sizes, bool $eager = false, ?string $alt = null): string
    {
        return '<img src="' . e(self::src($i, 480)) . '" srcset="' . e(self::srcset($i)) . '" sizes="' . $sizes . '" width="' . (int) $i['width'] . '" height="' . (int) $i['height'] . '" alt="' . e($alt ?? $i['alt']) . '"' . ($eager ? ' fetchpriority="high"' : ' loading="lazy"') . ' decoding="async">';
    }

    /** The color behind a picture, safe in a style attribute. The column says 'none' for a transparent cut-out; anything unknown counts as white. */
    private static function plate(array $i): string
    {
        $p = (string) ($i['plate'] ?? '');
        return $p === 'none' ? 'transparent' : (preg_match('/^#[0-9a-f]{6}\z/', $p) ? $p : '#ffffff');
    }

    /** 'cut' = transparent cut-out, for any ground; 'white' = white ground, shown with multiply on a light one; 'photo' = fills its plate. */
    public static function kind(array $i): string
    {
        return match (self::plate($i)) {
            'transparent' => 'cut',
            '#ffffff' => 'white',
            default => 'photo',
        };
    }

    /** The attributes of the box a product picture stands in. Displays make their own light, so their cut-outs stand on the dark set. Without a picture a card has its name there (data-bare). */
    private static function stand(string $class, array $p, ?array $i): string
    {
        $kind = $i ? self::kind($i) : 'none';
        $dark = $kind === 'none' || ($kind === 'cut' && $p['schematic'] === 'oled');
        return 'class="' . $class . ' ' . ($dark ? 'set-dark' : 'set') . '" data-kind="' . $kind . '"'
            . (in_array($p['schematic'], ['thermal-core', 'monocular'], true) && in_array($kind, ['cut', 'white'], true) ? ' data-heat' : '')
            . ($kind === 'photo' && $i['width'] >= 640 ? ' data-fill' : '')
            . ($i ? ' style="--w:' . (int) $i['width'] . 'px;--ar:' . round($i['width'] / max(1, (int) $i['height']), 3) . ($kind === 'photo' ? ';--plate:' . self::plate($i) : '') . '"' : '');
    }

    // ---------------------------------------------------------------- catalogue
    public static function price(array $p): string
    {
        if ($p['price_cents'] === null) {
            return '';
        }
        return $p['sale_price_cents'] !== null
            ? '<span class="pub-price"><del><span class="sr-only">Was </span>' . money($p['price_cents']) . '</del> <ins><span class="sr-only">Now </span>' . money($p['sale_price_cents']) . '</ins></span>'
            : '<span class="pub-price">' . money($p['price_cents']) . '</span>';
    }

    /** The whole card is the link. The summary shows where there are no figures, and in a band. Where it ends in "Request a quote …" that is left to the last line, and so is a rest that only repeats the name. */
    private static function card(array $p, string $h, bool $wide, ?array $i): string
    {
        $fig = '';
        foreach (array_slice($p['highlights'], 0, 3) as $n => $x) {
            $fig .= ($n ? '<span><i> · </i>' : '<b>') . e(self::nb((string) $x)) . ($n ? '</span>' : '</b>');
        }
        $sum = $p['summary'];
        if ($fig === '' && $p['price_cents'] === null && preg_match('/^(.*?)\s*Request a quote [^.]+\.?$/s', $sum, $m)) {
            $words = static fn ($s) => (string) preg_replace('/\band\b|[^\p{L}\p{N}]+/u', '', mb_strtolower($s));
            $sum = str_starts_with($words($m[1]), $words($p['name'])) ? '' : $m[1];
        }
        return '<article class="pub-card" data-slug="' . e($p['slug']) . '"' . ($p['price_cents'] !== null ? ' data-priced' : '') . ($fig === '' ? ' data-plain' : '') . ($i ? '' : ' data-bare') . '>'
            . '<div ' . self::stand('pub-plate', $p, $i) . '>' . ($i ? self::img($i, $wide ? '(min-width: 64rem) 46vw, 92vw' : '(min-width: 64rem) 22vw, 46vw', false, '') : '') . '</div>'
            . '<div class="pub-card__body"><' . $h . ' class="pub-card__name"><a href="/product/' . e($p['slug']) . '/">' . e($p['name']) . '</a></' . $h . '>'
            . ($sum !== '' ? '<p class="pub-card__sum">' . e(self::nb($sum)) . '</p>' : '') . ($fig !== '' ? '<p class="pub-card__fig">' . $fig . '</p>' : '')
            . '<p class="pub-card__foot">' . (self::price($p) ?: '<span class="pub-quote">Request a Quote</span>') . '</p></div></article>';
    }

    /** The grid closes for any number of cards (published.css): the same ones are wide here and there. $seen: the picture the page already shows large. */
    public static function cards(array $products, string $h = 'h3', ?array $seen = null): string
    {
        $c = count($products);
        $out = '';
        $used = $seen ? [self::sameAs($seen) => -9] : [];
        $count = [];
        foreach (array_values($products) as $n => $p) {
            $i = self::cardPicture($p['images'], $n, $used, $count);
            if ($i) {
                $used[self::sameAs($i)] = $n;
                $count[self::sameAs($i)] = ($count[self::sameAs($i)] ?? 0) + 1;
            }
            $out .= self::card($p, $h, ($c % 4 === 3 && $n === 0) || ($c % 4 === 2 && $n < 2) || ($c % 4 === 1 && $n === $c - 1), $i);
        }
        return $out;
    }

    /** One file, under whichever product's folder it was stored: the name ends in a hash of its content. */
    private static function sameAs(array $i): string
    {
        return (string) preg_replace('#^.*[/.]#', '', (string) $i['path_base']);
    }

    /** Several products share their photos. A card shows the product's own main picture, unless the card beside it or above it (four or two places back) already does:
        then another of its own pictures of the same sort, the one seen least so far. Its page always opens with the main one. */
    private static function cardPicture(array $images, int $n, array $used, array $count): ?array
    {
        $main = $images[0] ?? null;
        if (!$main) {
            return null;
        }
        $photo = self::kind($main) === 'photo';
        $best = null;
        $score = PHP_INT_MAX;
        foreach ($images as $k => $i) {
            if ((self::kind($i) === 'photo') !== $photo) {
                continue;
            }
            $at = $used[self::sameAs($i)] ?? null;
            $near = $at !== null && in_array($n - $at, [1, 2, 4], true) || $at === -9;
            $s = ($near ? 1000 : 0) + 10 * ($count[self::sameAs($i)] ?? 0) + min(9, $k);
            if ($s < $score) {
                [$best, $score] = [$i, $s];
            }
        }
        return $best;
    }

    public static function docs(array $docs): string
    {
        $out = '';
        foreach ($docs as $d) {
            $mb = (int) $d['file_bytes'] > 0 ? ((int) $d['file_bytes'] >= 1048576 ? number_format($d['file_bytes'] / 1048576, 1) . ' MB' : max(1, (int) round($d['file_bytes'] / 1024)) . ' KB') : '';
            $out .= '<li><a class="pub-doc" href="' . e($d['file_path']) . '"><span class="pub-doc__t">' . e($d['title']) . '</span> <span class="pub-doc__m">PDF' . ($mb !== '' ? ', ' . $mb : '') . '</span></a></li>';
        }
        return $out === '' ? '' : '<ul class="pub-docs">' . $out . '</ul>';
    }

    /** Short names for the filter bar. A line that is renamed in the admin shows its new name. */
    private const SHORT = ['Thermal Cores & Components' => 'Thermal Cores', 'Mini Thermal Scope Line' => 'Thermal Scopes', 'Next Level Media Processors' => 'Media Processors', 'Software Engineering & Smart Integration' => 'Software'];
    /** The lines that open with a stage, by their drawing, and its ground. */
    private const OPENER = ['thermal-core' => 'night', 'monocular' => 'set', 'oled' => 'set-dark'];

    public static function catalog(array $lines): string
    {
        $chips = $sections = '';
        $priced = false;
        foreach ($lines as $c) {
            $chips .= '<a href="#' . e($c['slug']) . '" data-filter="' . e($c['slug']) . '">' . e(self::SHORT[$c['name']] ?? $c['name']) . '</a>';
            foreach ($c['products'] as $p) {
                $priced = $priced || $p['price_cents'] !== null;
            }
            $note = (string) $c['note_path'];
            $set = self::OPENER[$c['schematic']] ?? '';
            $art = $set !== '' ? self::part('line-' . $c['schematic']) : '';
            $sections .= '<section class="pub-line" id="' . e($c['slug']) . '" data-line="' . e($c['slug']) . '" aria-labelledby="h-' . e($c['slug']) . '" tabindex="-1">'
                . '<header class="pub-line__head' . ($art !== '' ? " pub-opener $set\" data-set=\"$set" : '') . '"><h2 id="h-' . e($c['slug']) . '">' . e($c['name']) . '</h2>'
                . '<div class="pub-line__text"><div class="pub-prose">' . self::nb(Markdown::product($c['intro_md'])) . '</div>'
                . ($note !== '' ? '<p class="pub-more"><a href="' . e($note) . '">' . (str_contains($note, '#') ? 'More on this work' : 'How it works') . '<span class="sr-only">: ' . e($c['name']) . '</span></a></p>' : '')
                . '</div>' . $art . '</header>'
                . ($c['products'] ? '<div class="pub-grid">' . self::cards($c['products']) . '</div>' : '')
                . (trim($c['more_md']) !== '' ? '<div class="pub-prose pub-prose--cols">' . Markdown::product($c['more_md']) . '</div>' : '')
                . self::docs($c['documents']) . '</section>';
        }
        return '<nav class="pub-chips" id="all" aria-label="Product lines"><div class="pub-chips__row"><div class="pub-chips__in"><a href="#all" data-filter="all" aria-current="true">All lines</a>'
            . ($priced ? '<a href="#order-online" data-filter="order-online">Order online</a>' : '') . $chips . '</div></div></nav><div class="pub-lines" id="order-online">' . $sections . '</div>';
    }

    // ---------------------------------------------------------------- one product
    private const HERO = '(min-width: 64rem) 44vw, (min-width: 48rem) 60vw, 80vw';

    /** The stage at the top of a product page: the main picture, and the others along its bottom edge. Every picture is a link to its large version, which the script opens in place. Without pictures the words are the stage (.is-bare). */
    public static function heroMedia(array $p): string
    {
        $all = array_values($p['images']);
        if (!$all) {
            return '';
        }
        $li = '';
        $more = count($all) - 6;
        foreach (array_slice($all, 1) as $n => $i) {
            $li .= '<li><a href="' . e(self::src($i, 1600)) . '" data-n="' . ($n + 1) . '" data-kind="' . self::kind($i) . '"' . ($more > 1 && $n === 5 ? ' data-more="+' . $more . '"' : '') . '>' . self::img($i, '80px', false, $i['alt'] !== '' ? null : $p['name']) . '</a></li>';
        }
        return '<div ' . self::stand('pub-stage', $p, $all[0]) . '><a class="pub-stage__main" href="' . e(self::src($all[0], 1600)) . '" data-n="0">' . self::img($all[0], self::HERO, true, $all[0]['alt'] !== '' ? null : $p['name']) . '</a>'
            . ($li !== '' ? '<ul class="pub-thumbs" aria-label="More pictures">' . $li . '</ul>' : '') . '</div>';
    }

    public static function highlights(array $p): string
    {
        $li = '';
        foreach ($p['highlights'] as $x) {
            $li .= '<li>' . e(self::nb((string) $x)) . '</li>';
        }
        return $li === '' ? '' : '<ul class="pub-figs" aria-label="Highlights">' . $li . '</ul>';
    }

    public static function buy(array $p): string
    {
        $doc = $p['documents'][0] ?? null;
        $ask = '<a class="btn btn--primary" href="#quote">Request a Quote</a><a class="btn" href="tel:+16022844777">+1 (602) 284-4777</a>';
        return '<div class="pub-buy">' . ($p['price_cents'] !== null
                ? '<p class="pub-buy__price">' . self::price($p) . '</p><div class="pub-buy__act js-only" data-island="buy">' . self::part('buy', $p['name']) . '</div><div class="pub-buy__act no-js-only"><div class="pub-buy__row">' . $ask . '</div></div>'
                : '<div class="pub-buy__act"><div class="pub-buy__row">' . $ask . '</div></div>')
            . ($doc ? '<p class="pub-more"><a href="' . e($doc['file_path']) . '">Download datasheet<span class="sr-only">: ' . e($doc['title']) . '</span></a></p>' : '') . '</div>';
    }

    private static function section(string $id, string $title, string $body, string $class = ''): string
    {
        return '<section class="pub-sec' . ($class !== '' ? " $class" : '') . '" id="' . $id . '" aria-labelledby="h-' . $id . '"' . (str_contains($class, 'night') ? ' data-ground="night"' : '') . '><div class="wrap pub-sec__in"><h2 id="h-' . $id . '">' . $title . '</h2>' . $body . '</div></section>';
    }

    /** The two angles to scale: the device at the left, what it sees fading into the distance at the right. The figure stands above the drawing, clear of every line. */
    private static function fov(array $f): string
    {
        $set = [];
        foreach (['Horizontal' => $f[0], 'Vertical' => $f[1]] as $name => $deg) {
            $a = deg2rad(max(0.1, min(170.0, (float) $deg)) / 2);
            $r = min(500.0, 190 / sin($a));
            $set[$name] = [$deg, round(66 + $r * cos($a), 1), round($r * sin($a), 1), round($r, 1)];
        }
        $m = (int) ceil(max(28, $set['Horizontal'][2], $set['Vertical'][2])) + 6;
        $out = '';
        foreach ($set as $name => [$deg, $x, $y, $r]) {
            $up = $m - $y;
            $low = $m + $y;
            $out .= '<div class="pub-wedge"><p><b>' . e((string) $deg) . '°</b> ' . $name . '</p><svg viewBox="0 0 572 ' . 2 * $m . '" aria-hidden="true"><g class="pub-wedge__open"><path class="pub-wedge__see" d="M66 ' . "{$m}L$x {$up}A$r $r 0 0 1 $x {$low}z" . '"/><path class="pub-wedge__edge" d="M' . "$x {$up}L66 {$m}L$x $low" . '"/></g>'
                . '<rect x="0" y="' . ($m - 24) . '" width="38" height="48" rx="7"/><rect x="40" y="' . ($m - 15) . '" width="9" height="30" rx="2"/><rect x="51" y="' . ($m - 19) . '" width="15" height="38" rx="4"/></svg></div>';
        }
        return '<figure class="pub-fov set"><svg width="0" height="0" aria-hidden="true"><linearGradient id="far" gradientUnits="userSpaceOnUse" x1="66" x2="566"><stop stop-color="#2b5fe0" stop-opacity=".5"/><stop offset="1" stop-color="#2b5fe0" stop-opacity="0"/></linearGradient><linearGradient id="far-edge" gradientUnits="userSpaceOnUse" x1="66" x2="566"><stop stop-color="#2b5fe0"/><stop offset=".45" stop-color="#2b5fe0"/><stop offset="1" stop-color="#2b5fe0" stop-opacity="0"/></linearGradient></svg>' . $out . '<figcaption>Angles drawn to scale</figcaption></figure>';
    }

    public static function details(array $p, array $related): string
    {
        $out = '';
        if ($p['schematic'] !== 'none') {
            $out .= self::section('built', 'How it’s built', '<div class="pub-draw" data-island="schematic" data-kind="' . e($p['schematic']) . '">' . self::drawing($p) . '</div>', 'pub-sec--draw night');
        }
        if (trim($p['description_md']) !== '') {
            $out .= self::section('description', 'Description', '<div class="pub-prose">' . self::nb(Markdown::product($p['description_md'])) . '</div>', 'pub-sec--side');
        }
        if ($p['specs'] || $p['spec_tables']) {
            $s = '';
            $n = 0;
            foreach ($p['specs'] as $g) {
                $rows = '';
                foreach ($g['rows'] ?? [] as $r) {
                    $rows .= '<tr><th scope="row">' . e((string) ($r['label'] ?? '')) . '</th><td>' . e(self::nb((string) ($r['value'] ?? ''))) . '</td></tr>';
                }
                $id = 'spec-' . ++$n;
                $s .= '<div class="pub-group"><h3 id="' . $id . '">' . e((string) ($g['title'] ?? '')) . '</h3><table class="pub-spec" aria-labelledby="' . $id . '"><tbody>' . $rows . '</tbody></table></div>';
            }
            foreach ($p['spec_tables'] as $t) {
                // One series code over two variants: as in the source table, one cell across both columns, not the same code twice.
                $head = '';
                $cols = array_values(array_map('strval', $t['head'] ?? []));
                foreach ($cols as $k => $c) {
                    $joins = $k > 0 && $c !== '';
                    if ($joins && $c === $cols[$k - 1] && $k > 1) {
                        continue;
                    }
                    $span = 1;
                    while ($joins && ($cols[$k + $span] ?? null) === $c) {
                        $span++;
                    }
                    $head .= '<th scope="col"' . ($span > 1 ? ' colspan="' . $span . '"' : '') . '>' . e($c) . '</th>';
                }
                $body = '';
                foreach ($t['rows'] ?? [] as $r) {
                    $cells = '';
                    foreach ($r as $k => $c) {
                        $cells .= $k === 0 ? '<th scope="row">' . e((string) $c) . '</th>' : '<td>' . e(self::nb((string) $c)) . '</td>';
                    }
                    $body .= "<tr>$cells</tr>";
                }
                $title = (string) ($t['title'] ?? 'Table');
                $s .= '<div class="pub-group pub-group--wide"><h3>' . e($title) . '</h3><div class="pub-scroll" tabindex="0" role="region" aria-label="' . e($title) . '"><table class="pub-table"><thead><tr>' . "$head</tr></thead><tbody>$body</tbody></table></div></div>";
            }
            $out .= self::section('specifications', 'Specifications', '<div class="pub-specs">' . $s . '</div>', 'pub-sec--side');
        }
        if ((float) $p['fov_h'] > 0 && (float) $p['fov_v'] > 0) {
            $f = static fn ($v) => str_contains((string) $v, '.') ? rtrim(rtrim((string) $v, '0'), '.') : (string) $v;
            $out .= self::section('field-of-view', 'Field of view', self::fov([$f($p['fov_h']), $f($p['fov_v'])]));
        }
        if ($p['video_url'] !== '') {
            $out .= self::section('video', 'Video', '<div class="pub-video" data-island="video" data-url="' . e($p['video_url']) . '" data-title="' . e($p['name']) . '"><a href="' . e($p['video_url']) . '">Watch the video</a></div>');
        }
        if ($p['documents']) {
            $out .= self::section('downloads', 'Downloads', self::docs($p['documents']), 'pub-sec--side');
        }
        if ($related) {
            $out .= self::section('related', 'Related products', '<div class="pub-grid">' . self::cards($related, 'h3', $p['images'][0] ?? null) . '</div>');
        }
        // The page ends with its form, on the night block that the footer stands on.
        return $out . '<section class="pub-ask night night--end" id="quote" aria-labelledby="h-quote" tabindex="-1" data-ground="night"><div class="wrap pub-ask__in"><div class="pub-ask__text"><h2 id="h-quote">Request a Quote</h2><p class="pub-ask__or"><a href="tel:+16022844777">+1 (602) 284-4777</a><a href="mailto:info@advancedemc.com">info@advancedemc.com</a></p></div>'
            . '<div class="pub-form sheet" data-island="quote">' . (self::part('quote', $p['name']) ?: '<p>Call <a class="link" href="tel:+16022844777">+1 (602) 284-4777</a> or email <a class="link" href="mailto:info@advancedemc.com">info@advancedemc.com</a>.</p>') . '</div></div></section>';
    }

    // ---------------------------------------------------------------- news
    public static function postList(array $posts): string
    {
        $li = '';
        foreach ($posts as $n => $p) {
            $c = News::cover($p);
            $li .= '<li class="pub-post">' . ($c ? '<div class="pub-post__img">' . self::img($c, '(min-width: 900px) 40vw, 92vw', $n === 0, '') . '</div>' : '')
                . '<div class="pub-post__body"><p class="pub-index"><time datetime="' . News::iso($p) . '">' . News::date($p) . '</time></p><h2><a href="/' . e($p['slug']) . '/">' . e($p['title']) . '</a></h2><p>' . e($p['excerpt']) . '</p><span class="pub-card__go" aria-hidden="true">Read the post</span></div></li>';
        }
        return $li === '' ? '<p class="pub-empty">No news yet.</p>' : '<ul class="pub-posts">' . $li . '</ul>';
    }

    public static function postCover(array $p): string
    {
        $c = News::cover($p);
        return $c ? '<figure class="pub-cover">' . self::img($c, '(min-width: 1100px) 1000px, 94vw', true) . '</figure>' : '';
    }

    public static function postBody(array $p): string
    {
        $video = $p['video_url'] !== '' ? '<div class="pub-video" data-island="video" data-url="' . e($p['video_url']) . '" data-title="' . e($p['title']) . '"><a href="' . e($p['video_url']) . '">Watch the video</a></div>' : '';
        return '<div class="pub-prose pub-prose--post">' . $video . Markdown::news($p['body_md']) . '</div>';
    }

    // ---------------------------------------------------------------- head
    private static function head(string $title, string $description, string $path, ?string $image, string $type, array $preload, array $ld, array $crumbs): array
    {
        $list = [];
        foreach ($crumbs as $n => [$name, $href]) {
            $list[] = ['@type' => 'ListItem', 'position' => $n + 1, 'name' => $name, 'item' => self::SITE . $href];
        }
        return ['title' => $title, 'description' => $description, 'path' => $path, 'image' => $image ?? '/og/default.jpg', 'type' => $type, 'preload' => $preload,
            'ld' => array_merge($ld, [['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $list]])];
    }

    public static function productHead(array $p): array
    {
        $i = $p['images'][0] ?? null;
        $og = $i ? $i['path_base'] . '.og.jpg' : null;
        $path = '/product/' . $p['slug'] . '/';
        $ld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $p['name'], 'description' => $p['summary'], 'url' => self::SITE . $path, 'category' => $p['category_name']];
        if ($i) {
            $ld['image'] = [self::SITE . self::src($i, 1600), self::SITE . $og];
        }
        if ($p['sku'] !== '') {
            $ld['sku'] = $p['sku'];
        }
        $ld['brand'] = ['@type' => 'Brand', 'name' => 'AEMC Technologies'];
        if (($unit = Catalog::unit($p)) !== null) {
            $ld['offers'] = ['@type' => 'Offer', 'price' => number_format($unit / 100, 2, '.', ''), 'priceCurrency' => 'USD', 'url' => self::SITE . $path];
        }
        $title = $p['name'] . ' — ' . $p['category_name'] . ' | AEMC Technologies';
        if (mb_strlen($title) > 65) {
            $title = $p['name'] . ' | AEMC Technologies';
        }
        return self::head($title, $p['summary'], $path, $og, 'product', $i ? ['srcset' => self::srcset($i), 'sizes' => self::HERO, 'href' => self::src($i, 480)] : [], [$ld],
            [['Home', '/'], ['Products', '/products/'], [$p['name'], $path]]);
    }

    public static function postHead(array $p): array
    {
        $c = News::cover($p);
        $og = $c ? $c['path_base'] . '.og.jpg' : null;
        $path = '/' . $p['slug'] . '/';
        $ld = ['@context' => 'https://schema.org', '@type' => 'NewsArticle', 'headline' => mb_substr($p['title'], 0, 110), 'description' => $p['description'] ?: $p['excerpt'], 'datePublished' => str_replace(' ', 'T', (string) $p['published_at']) . 'Z', 'dateModified' => str_replace(' ', 'T', (string) $p['updated_at']) . 'Z', 'url' => self::SITE . $path, 'publisher' => ['@type' => 'Organization', 'name' => 'AEMC Technologies', 'url' => self::SITE . '/']];
        $ld['author'] = $ld['publisher'];
        if ($og) {
            $ld['image'] = [self::SITE . $og];
        }
        $t = $p['title'] . ' | AEMC Technologies';
        return self::head(mb_strlen($t) > 70 ? $p['title'] : $t, $p['description'] ?: $p['excerpt'], $path, $og, 'article', $c ? ['srcset' => self::srcset($c), 'sizes' => '(min-width: 1100px) 1000px, 94vw', 'href' => self::src($c, 480)] : [], [$ld], [['Home', '/'], ['News', '/news/'], [$p['title'], $path]]);
    }

    public static function productsHead(): array
    {
        return self::head('Products: thermal cores, displays, processors | AEMC Technologies', 'Thermal camera cores, thermal scopes, oLED and FLCOS microdisplays, media processors and components from AEMC Technologies. Order online or request a quote.', '/products/', null, 'website', [], [], [['Home', '/'], ['Products', '/products/']]);
    }

    public static function newsHead(): array
    {
        return self::head('News & Insights | AEMC Technologies', 'Read the latest news and insights from AEMC Technologies. Stay informed about our innovations, projects, and industry trends.', '/news/', null, 'website', [], [], [['Home', '/'], ['News', '/news/']]);
    }

    public static function headHtml(array $h): string
    {
        $url = self::SITE . $h['path'];
        $out = '<title>' . e($h['title']) . '</title><meta name="description" content="' . e($h['description']) . '"><link rel="canonical" href="' . e($url) . '">'
            . '<meta property="og:site_name" content="AEMC Technologies"><meta property="og:locale" content="en_US"><meta property="og:type" content="' . e($h['type']) . '"><meta property="og:title" content="' . e($h['title']) . '"><meta property="og:description" content="' . e($h['description']) . '"><meta property="og:url" content="' . e($url) . '"><meta property="og:image" content="' . e(self::SITE . $h['image']) . '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">';
        if ($h['preload']) {
            $out = '<link rel="preload" as="image" href="' . e($h['preload']['href']) . '" imagesrcset="' . e($h['preload']['srcset']) . '" imagesizes="' . e($h['preload']['sizes']) . '" fetchpriority="high">' . $out;
        }
        foreach ($h['ld'] as $ld) {
            $out .= '<script type="application/ld+json">' . self::script($ld) . '</script>';
        }
        return $out;
    }

    /** JSON that can sit inside a script element whatever the text holds. */
    public static function script(array $data): string
    {
        return (string) json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }
}
