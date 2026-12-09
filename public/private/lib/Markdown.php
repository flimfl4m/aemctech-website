<?php
// Markdown-lite. src/lib/markdown.ts is its twin; tests/fixtures/markdown.json proves they agree.
declare(strict_types=1);

final class Markdown
{
    public static function product(string $md): string
    {
        return self::render($md, false);
    }

    public static function news(string $md): string
    {
        return self::render($md, true);
    }

    private static function render(string $md, bool $news): string
    {
        $md = str_replace(["\xEF\xBB\xBF", "\r\n", "\r"], ['', "\n", "\n"], $md);
        $md = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $md);
        $lines = explode("\n", $md);
        $out = [];
        $para = [];
        $flush = static function () use (&$out, &$para): void {
            if ($para) {
                $out[] = '<p>' . self::inline(implode(' ', $para)) . '</p>';
                $para = [];
            }
        };
        $n = count($lines);
        for ($i = 0; $i < $n; $i++) {
            $line = rtrim($lines[$i], " \t");
            if ($line === '') {
                $flush();
                continue;
            }
            if (str_starts_with($line, '## ')) {
                $flush();
                $t = $news ? 'h2' : 'h3';
                $out[] = "<$t>" . self::inline(substr($line, 3)) . "</$t>";
                continue;
            }
            if (str_starts_with($line, '- ')) {
                $flush();
                $li = '';
                for (; $i < $n && str_starts_with($lines[$i], '- '); $i++) {
                    $li .= '<li>' . self::inline(rtrim(substr($lines[$i], 2), " \t")) . '</li>';
                }
                $i--;
                $out[] = "<ul>$li</ul>";
                continue;
            }
            if ($news) {
                if (str_starts_with($line, '### ')) {
                    $flush();
                    $out[] = '<h3>' . self::inline(substr($line, 4)) . '</h3>';
                    continue;
                }
                if (preg_match('/^[0-9]{1,3}\. /', $line)) {
                    $flush();
                    $li = '';
                    for (; $i < $n && preg_match('/^[0-9]{1,3}\. /', $lines[$i], $m); $i++) {
                        $li .= '<li>' . self::inline(rtrim(substr($lines[$i], strlen($m[0])), " \t")) . '</li>';
                    }
                    $i--;
                    $out[] = "<ol>$li</ol>";
                    continue;
                }
                if (str_starts_with($line, '> ')) {
                    $flush();
                    $qt = [];
                    for (; $i < $n && str_starts_with($lines[$i], '> '); $i++) {
                        $qt[] = rtrim(substr($lines[$i], 2), " \t");
                    }
                    $i--;
                    $out[] = '<blockquote><p>' . self::inline(implode(' ', $qt)) . '</p></blockquote>';
                    continue;
                }
                if ($line === '```') {
                    $flush();
                    $pre = [];
                    for ($i++; $i < $n && rtrim($lines[$i], " \t") !== '```'; $i++) {
                        $pre[] = $lines[$i];
                    }
                    $out[] = '<pre tabindex="0"><code>' . self::esc(implode("\n", $pre)) . '</code></pre>';
                    continue;
                }
                if ($line[0] === '|' && isset($lines[$i + 1]) && preg_match('/^\|[ |:-]+\|[ \t]*\z/', $lines[$i + 1])) {
                    $flush();
                    $head = self::cells($line);
                    $html = '<thead><tr>' . implode('', array_map(static fn ($c) => '<th scope="col">' . self::inline($c) . '</th>', $head)) . '</tr></thead><tbody>';
                    for ($i += 2; $i < $n && $lines[$i] !== '' && $lines[$i][0] === '|'; $i++) {
                        $html .= '<tr>' . implode('', array_map(static fn ($c) => '<td>' . self::inline($c) . '</td>', self::cells($lines[$i]))) . '</tr>';
                    }
                    $i--;
                    $out[] = '<div class="pub-scroll" tabindex="0" role="region" aria-label="Table"><table>' . $html . '</tbody></table></div>';
                    continue;
                }
                if (preg_match('/^!\[([^\]]*)\]\((\/(?:assets|uploads)\/[A-Za-z0-9._\/-]+)\)\{([0-9]{1,5})×([0-9]{1,5})\}\z/', $line, $m)) {
                    $flush();
                    $out[] = '<figure class="pub-figure"><img src="' . self::esc($m[2]) . '" alt="' . self::esc($m[1]) . '" width="' . $m[3] . '" height="' . $m[4] . '" loading="lazy" decoding="async"></figure>';
                    continue;
                }
            }
            $para[] = $line;
        }
        $flush();
        return implode("\n", $out);
    }

    private static function cells(string $line): array
    {
        return array_map(static fn ($c) => trim($c, " \t"), explode('|', trim(trim($line, " \t"), '|')));
    }

    private static function esc(string $s): string
    {
        return str_replace(['&', '<', '>', '"', "'"], ['&amp;', '&lt;', '&gt;', '&quot;', '&#39;'], $s);
    }

    /** Links become tokens first, so emphasis never touches an address. */
    public static function inline(string $s): string
    {
        $links = [];
        $s = (string) preg_replace_callback('/\[([^\[\]]+)\]\(([^() \t<>"]+)\)/', static function (array $m) use (&$links): string {
            if (!preg_match('/^(?:https:\/\/|mailto:|tel:|\/(?!\/))/', $m[2])) {
                return $m[0];
            }
            $ext = str_starts_with($m[2], 'https:') ? ' rel="noopener"' : '';
            $links[] = '<a href="' . self::esc($m[2]) . '"' . $ext . '>' . self::bold(self::esc($m[1])) . '</a>';
            return "\x01" . (count($links) - 1) . "\x01";
        }, $s);
        $s = self::bold(self::esc($s));
        return (string) preg_replace_callback('/\x01([0-9]+)\x01/', static fn (array $m): string => $links[(int) $m[1]] ?? '', $s);
    }

    private static function bold(string $s): string
    {
        return (string) preg_replace('/\*\*([^*]+)\*\*/', '<strong>$1</strong>', $s);
    }
}
