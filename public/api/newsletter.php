<?php
// Newsletter: POST subscribes, GET ?u=<token> unsubscribes.
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $t = is_string($_GET['u'] ?? null) ? $_GET['u'] : '';
    if (preg_match('/^[0-9a-f]{64}$/', $t)) {
        db()->prepare("UPDATE newsletter_subscribers SET status = 'unsubscribed' WHERE token_hash = ?")->execute([hash('sha256', $t)]);
    }
    header('Cache-Control: no-store');
    header('Location: /contact-us/?unsubscribed=1', true, 303);
    exit;
}
[$in, $dry] = Forms::open('GET, POST');
$err = [];
$email = Forms::email($in, $err);
Forms::consent($in, $err);
Forms::gate($in, $err, $dry, 'newsletter', [[5, 900], [20, 86400]]);

$st = db()->prepare('SELECT id, status FROM newsletter_subscribers WHERE email = ?');
$st->execute([$email]);
$row = $st->fetch();
if (!$row || $row['status'] !== 'subscribed') {
    $token = bin2hex(random_bytes(32));
    db()->prepare("INSERT INTO newsletter_subscribers (email, status, token_hash, consent_at, ip_hash) VALUES (?, 'subscribed', ?, NOW(), ?)
        ON DUPLICATE KEY UPDATE status = 'subscribed', token_hash = VALUES(token_hash), consent_at = NOW(), ip_hash = VALUES(ip_hash)")->execute([$email, hash('sha256', $token), ip_hash()]);
    Mailer::send($email, 'You are subscribed to AEMC Technologies updates',
        "Thank you for subscribing to updates from AEMC Technologies.\n\nIf you did not ask for this, or no longer want it, unsubscribe here:\n" . site_origin() . '/api/newsletter.php?u=' . $token . "\n\nAEMC Technologies\n+1 (602) 284-4777\ninfo@advancedemc.com\n");
}
json_out(['ok' => true]);
