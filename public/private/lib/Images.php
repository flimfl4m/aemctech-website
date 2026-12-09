<?php
// Uploaded pictures: checked, turned upright, re-encoded (which drops metadata and anything hidden in the file), cut to sizes.
// Product pictures also lose their empty margins and get a kind, by the same rules as scripts/pictures.mjs: change both together.
declare(strict_types=1);

final class Images
{
    public const MAX_BYTES = 8 * 1024 * 1024;
    private const WIDTHS = [480, 960, 1600];
    private const WHITE = 244;
    private const MARGIN = 0.04;

    /** @return array{path_base: string, ext: string, widths: string, width: int, height: int, plate: string} */
    public static function store(string $tmp, string $sub): array
    {
        if (!extension_loaded('gd')) {
            Admin::fail('no_gd', 500);
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp);
        $size = @getimagesize($tmp);
        $types = [IMAGETYPE_JPEG => 'image/jpeg', IMAGETYPE_PNG => 'image/png', IMAGETYPE_WEBP => 'image/webp'];
        if (!$size || ($types[$size[2]] ?? '') !== $mime) {
            Admin::fail('not_image');
        }
        [$w, $h, $type] = $size;
        if ($w < 1 || $h < 1 || $w > 6000 || $h > 6000) {
            Admin::fail('image_too_large');
        }
        @ini_set('memory_limit', '512M');
        $src = match ($type) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($tmp),
            IMAGETYPE_PNG => @imagecreatefrompng($tmp),
            default => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($tmp) : false,
        };
        if (!$src) {
            Admin::fail('not_image');
        }
        if ($type === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            $turn = [3 => 180, 6 => -90, 8 => 90][(int) ((@exif_read_data($tmp) ?: [])['Orientation'] ?? 0)] ?? 0;
            if ($turn) {
                $src = imagerotate($src, $turn, 0);
                [$w, $h] = [imagesx($src), imagesy($src)];
            }
        }
        imagepalettetotruecolor($src);
        $webp = function_exists('imagewebp');
        // The window of the source that is shown: [left, top, width, height]. It may reach past the picture's edges, to keep the margin even.
        [$kind, $win] = str_starts_with($sub, 'products/') ? self::look($src, $w, $h) : ['photo', [0, 0, $w, $h]];
        $clear = $kind === 'cut' && $webp; // JPEG has no transparency: without WebP a cut-out goes on white.
        $plate = $clear ? 'none' : ($kind === 'photo' ? self::ground($src, $w, $h) : '#ffffff');
        $dir = Admin::uploadDir($sub);
        $name = bin2hex(random_bytes(8));
        $top = min($win[2], 1600);
        $widths = array_values(array_unique(array_merge(array_filter(self::WIDTHS, static fn ($x) => $x < $top), [$top])));
        foreach ($widths as $x) {
            $y = max(1, (int) round($win[3] * $x / $win[2]));
            $im = self::canvas($x, $y, $clear);
            self::draw($im, $src, $win, 0, 0, $x, $y);
            if ($kind === 'white') {
                self::whiten($im, $x, $y);
            }
            $file = "$dir/$name.$x." . ($webp ? 'webp' : 'jpg');
            if (!($webp ? imagewebp($im, $file, 82) : imagejpeg($im, $file, 84))) {
                Admin::fail('not_writable', 500);
            }
            @chmod($file, 0644);
        }
        // Link previews: some networks don't read WebP.
        $og = self::canvas(1200, 630);
        $k = min(1120 / $win[2], 570 / $win[3], 1.6);
        [$ow, $oh] = [max(1, (int) round($win[2] * $k)), max(1, (int) round($win[3] * $k))];
        self::draw($og, $src, $win, intdiv(1200 - $ow, 2), intdiv(630 - $oh, 2), $ow, $oh);
        imagejpeg($og, "$dir/$name.og.jpg", 84);
        @chmod("$dir/$name.og.jpg", 0644);
        return ['path_base' => "/uploads/$sub/$name", 'ext' => $webp ? 'webp' : 'jpg', 'widths' => (string) json_encode($widths), 'width' => $win[2], 'height' => $win[3], 'plate' => $plate];
    }

    private static function canvas(int $w, int $h, bool $clear = false): GdImage
    {
        $im = imagecreatetruecolor($w, $h);
        imagealphablending($im, !$clear);
        imagesavealpha($im, $clear);
        imagefilledrectangle($im, 0, 0, $w - 1, $h - 1, (int) imagecolorallocatealpha($im, 255, 255, 255, $clear ? 127 : 0));
        return $im;
    }

    /** Draws the window of the source into a box of the canvas; what lies outside the source stays the canvas's ground. */
    private static function draw(GdImage $im, GdImage $src, array $win, int $x, int $y, int $w, int $h): void
    {
        [$l, $t, $ww, $wh] = $win;
        [$x0, $y0, $x1, $y1] = [max(0, $l), max(0, $t), min(imagesx($src), $l + $ww), min(imagesy($src), $t + $wh)];
        [$kx, $ky] = [$w / $ww, $h / $wh];
        imagecopyresampled($im, $src, $x + (int) round(($x0 - $l) * $kx), $y + (int) round(($y0 - $t) * $ky), $x0, $y0, max(1, (int) round(($x1 - $x0) * $kx)), max(1, (int) round(($y1 - $y0) * $ky)), $x1 - $x0, $y1 - $y0);
    }

    /** A photo's white ground is never quite white, and shown with multiply it would stand there as a faint gray box: the tones that count as white become white, those just below (from 236) ease into it. */
    private static function whiten(GdImage $im, int $w, int $h): void
    {
        $new = []; // per color: most pixels share a few
        for ($y = 0; $y < $h; $y++) {
            for ($x = 0; $x < $w; $x++) {
                $c = imagecolorat($im, $x, $y) & 0xffffff;
                if ($c !== 0xffffff && ($c & 0xe0e0e0) === 0xe0e0e0) {
                    if (!isset($new[$c])) {
                        $rgb = [$c >> 16, $c >> 8 & 255, $c & 255];
                        $t = max(0, min(1, (min($rgb) - 236) / (self::WHITE - 236)));
                        [$r, $g, $b] = array_map(static fn ($v) => $v + (int) round((255 - $v) * $t), $rgb);
                        $new[$c] = $r << 16 | $g << 8 | $b;
                    }
                    if ($new[$c] !== $c) {
                        imagesetpixel($im, $x, $y, $new[$c]);
                    }
                }
            }
        }
    }

    /**
     * What kind of picture it is, and the window that holds the object with an even margin. Looks at a copy of at most 400 pixels.
     * 'cut' = transparent with clean edges; 'white' = white ground, or a cut-out with a soft halo that only works on white; 'photo' = its own ground, never trimmed.
     * @return array{string, array{int, int, int, int}}
     */
    private static function look(GdImage $src, int $w, int $h): array
    {
        $all = [0, 0, $w, $h];
        $k = min(1, 400 / max($w, $h));
        [$sw, $sh] = [max(1, (int) round($w * $k)), max(1, (int) round($h * $k))];
        $im = self::canvas($sw, $sh, true);
        self::draw($im, $src, $all, 0, 0, $sw, $sh);
        $a = $low = []; // opacity 0-255, and the darkest of the three colors as seen on white
        $clear = $solid = $halo = 0;
        for ($y = 0; $y < $sh; $y++) {
            for ($x = 0; $x < $sw; $x++) {
                $c = (int) imagecolorat($im, $x, $y);
                $o = (int) round((127 - ($c >> 24 & 127)) / 127 * 255);
                $a[] = $o;
                $low[] = 255 - (255 - min($c >> 16 & 255, $c >> 8 & 255, $c & 255)) * $o / 255;
                $clear += $o <= 16 ? 1 : 0;
                $solid += $o >= 240 ? 1 : 0;
            }
        }
        if ($clear > $sw * $sh * 0.05) {
            // A clean edge is one soft pixel beside a solid one. A halo is soft pixels with nothing solid within two.
            foreach ($a as $i => $o) {
                if ($o > 16 && $o < 240) {
                    [$x, $y] = [$i % $sw, intdiv($i, $sw)];
                    for ($j = max(0, $y - 2); $j <= min($sh - 1, $y + 2); $j++) {
                        for ($n = max(0, $x - 2); $n <= min($sw - 1, $x + 2); $n++) {
                            if ($a[$j * $sw + $n] >= 240) {
                                continue 3;
                            }
                        }
                    }
                    $halo++;
                }
            }
            $kind = $halo > $solid * 0.02 ? 'white' : 'cut';
        } else {
            $ring = $white = 0;
            foreach ($low as $i => $v) {
                [$x, $y] = [$i % $sw, intdiv($i, $sw)];
                if ($x === 0 || $y === 0 || $x === $sw - 1 || $y === $sh - 1) {
                    $ring++;
                    $white += $v >= self::WHITE ? 1 : 0;
                }
            }
            $corners = true;
            foreach ([[1, 1], [$sw - 2, 1], [1, $sh - 2], [$sw - 2, $sh - 2]] as [$x, $y]) {
                $corners = $corners && $low[max(0, $y) * $sw + max(0, $x)] >= self::WHITE;
            }
            if (!$corners || $white < $ring * 0.75) {
                return ['photo', $all];
            }
            $kind = 'white';
        }
        // Two pixels in a row or column are enough to count, one may be dust.
        $cols = $rows = [];
        foreach ($a as $i => $o) {
            if ($kind === 'cut' ? $o > 16 : $low[$i] < self::WHITE) {
                $cols[$i % $sw] = ($cols[$i % $sw] ?? 0) + 1;
                $rows[intdiv($i, $sw)] = ($rows[intdiv($i, $sw)] ?? 0) + 1;
            }
        }
        $cols = array_keys(array_filter($cols, static fn ($n) => $n > 1));
        $rows = array_keys(array_filter($rows, static fn ($n) => $n > 1));
        if (!$cols || !$rows) {
            return [$kind, $all];
        }
        [$l, $t] = [min($cols) / $k, min($rows) / $k];
        [$bw, $bh] = [(max($cols) + 1) / $k - $l, (max($rows) + 1) / $k - $t];
        $m = max($bw, $bh) * self::MARGIN;
        return [$kind, [(int) round($l - $m), (int) round($t - $m), max(1, (int) round($bw + 2 * $m)), max(1, (int) round($bh + 2 * $m))]];
    }

    /** A photo's plate takes the average of its corners. Pure white is kept for the white kind. */
    private static function ground(GdImage $im, int $w, int $h): string
    {
        $sum = [0, 0, 0];
        foreach ([[1, 1], [$w - 2, 1], [1, $h - 2], [$w - 2, $h - 2]] as [$x, $y]) {
            $c = (int) imagecolorat($im, max(0, $x), max(0, $y));
            $o = (127 - ($c >> 24 & 127)) / 127; // as seen on white
            foreach ([16, 8, 0] as $n => $bits) {
                $sum[$n] += 255 - (255 - ($c >> $bits & 255)) * $o;
            }
        }
        $hex = sprintf('#%02x%02x%02x', ...array_map(static fn ($v) => (int) round($v / 4), $sum));
        return $hex === '#ffffff' ? '#fefefe' : $hex;
    }

    private static function ours(string $base): bool
    {
        return preg_match('#^/uploads/(?:products|posts)/[0-9]+/[0-9a-f]{16}\z#', $base) === 1;
    }

    public static function drop(string $base): void
    {
        if (self::ours($base)) {
            foreach (glob(site_root() . $base . '.*') ?: [] as $f) {
                @unlink($f);
            }
        }
    }

    /** Removes an item's folder once it holds nothing but the stub. */
    public static function dropDir(string $sub): void
    {
        $dir = site_root() . "/uploads/$sub";
        if (preg_match('#^(?:products|posts)/[0-9]+\z#', $sub) && is_dir($dir) && count(scandir($dir) ?: []) <= 3) {
            @unlink("$dir/index.html");
            @rmdir($dir);
        }
    }

    /** A copy for a duplicated product. Seed pictures are shared; they are never deleted. */
    public static function copy(string $base, string $sub): string
    {
        if (!self::ours($base)) {
            return $base;
        }
        $name = bin2hex(random_bytes(8));
        $dir = Admin::uploadDir($sub);
        foreach (glob(site_root() . $base . '.*') ?: [] as $f) {
            copy($f, "$dir/$name" . substr(basename($f), 16));
        }
        return "/uploads/$sub/$name";
    }
}
