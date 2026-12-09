<?php
declare(strict_types=1);

final class RateLimit
{
    /** Counts one hit in each fixed window; false when any limit [hits, seconds] is passed. */
    public static function hit(string $name, string $who, array $limits): bool
    {
        $ok = true;
        $now = time();
        foreach ($limits as [$max, $seconds]) {
            $start = intdiv($now, $seconds) * $seconds;
            $bucket = hash('sha256', "$name|$who|$seconds|$start");
            q('INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE hits = hits + 1', [$bucket, $start]);
            $ok = (int) q('SELECT hits FROM rate_limits WHERE bucket = ?', [$bucket])->fetchColumn() <= $max && $ok;
        }
        if (random_int(1, 50) === 1) {
            q('DELETE FROM rate_limits WHERE window_start < ?', [$now - 172800]);
        }
        return $ok;
    }

    /** Forgets the current window, after a good sign-in. */
    public static function clear(string $name, string $who, int $seconds): void
    {
        $start = intdiv(time(), $seconds) * $seconds;
        q('DELETE FROM rate_limits WHERE bucket = ?', [hash('sha256', "$name|$who|$seconds|$start")]);
    }
}
