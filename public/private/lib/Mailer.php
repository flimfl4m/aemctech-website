<?php
declare(strict_types=1);

final class Mailer
{
    public static function toBusiness(string $subject, array $fields, string $replyTo, string $replyName): bool
    {
        $body = '';
        foreach ($fields as $label => $value) {
            $body .= "$label: $value\n";
        }
        return self::send((string) (config()['mail']['to'] ?? ''), $subject, $body, $replyTo, $replyName);
    }

    /** Plain text, UTF-8, quoted-printable, CRLF. The recipient never comes from a header the visitor controls. */
    public static function send(string $to, string $subject, string $body, string $replyTo = '', string $replyName = ''): bool
    {
        $c = config()['mail'] ?? [];
        $from = self::clean((string) ($c['from'] ?? ''));
        $to = self::clean($to);
        if ($to === '' || $from === '') {
            error_log('[mail] no recipient or sender configured');
            return false;
        }
        $headers = [
            'From: ' . self::address((string) ($c['from_name'] ?? ''), $from),
            'Reply-To: ' . ($replyTo !== '' ? self::address($replyName, self::clean($replyTo)) : self::clean((string) ($c['to'] ?? $from))),
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: quoted-printable',
            'X-Auto-Response-Suppress: All',
        ];
        $text = quoted_printable_encode(str_replace("\n", "\r\n", str_replace(["\r\n", "\r"], "\n", $body)));
        $subject = mb_encode_mimeheader(self::clean($subject), 'UTF-8', 'B', "\r\n");
        $ok = @mail($to, $subject, $text, implode("\r\n", $headers), '-f' . $from);
        if (!$ok) {
            error_log('[mail] mail() failed');
        }
        return $ok;
    }

    public static function phoenixTime(): string
    {
        return (new DateTimeImmutable('now', new DateTimeZone('America/Phoenix')))->format('F j, Y, g:i a') . ' (Phoenix)';
    }

    private static function clean(string $s): string
    {
        return trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', $s));
    }

    private static function address(string $name, string $email): string
    {
        $name = str_replace(['"', '\\'], '', self::clean($name));
        if ($name === '') {
            return $email;
        }
        return (preg_match('/[^\x20-\x7E]/', $name) ? mb_encode_mimeheader($name, 'UTF-8', 'B', "\r\n") : '"' . $name . '"') . " <$email>";
    }
}
