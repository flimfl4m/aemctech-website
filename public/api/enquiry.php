<?php
// The contact and quote forms.
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

[$in, $dry] = Forms::open();
$form = $in['form'] ?? 'contact';
$err = [];
$v = Forms::person($in, $err);
$v['phone'] = Forms::phone($in, $err, false);
$v['message'] = Forms::text($in, 'message', $err, 10, 5000, true);
$product = null;
$v['topic'] = '';
if ($form === 'quote') {
    $slug = is_string($in['product'] ?? null) ? $in['product'] : '';
    $product = valid_slug($slug) ? Catalog::publicProduct($slug) : null;
    if ($product === null) {
        $err['product'] = $slug === '' ? 'required' : 'invalid';
    }
} elseif ($form === 'contact') {
    $topic = is_string($in['topic'] ?? null) ? $in['topic'] : '';
    if (!isset(Forms::TOPICS[$topic])) {
        $err['topic'] = $topic === '' ? 'required' : 'invalid';
    } else {
        $v['topic'] = $topic;
    }
} else {
    $err['form'] = 'invalid';
}
Forms::consent($in, $err);
Forms::gate($in, $err, $dry, 'enquiry', [[8, 900], [30, 86400]]);

$page = Forms::line($in['page'] ?? '', 190);
$st = db()->prepare('INSERT INTO enquiries (form, name, email, phone, topic, product_id, product_name, message, page_path, consent_at, ip_hash, user_agent) VALUES (?,?,?,?,?,?,?,?,?,NOW(),?,?)');
$st->execute([$form, $v['name'], $v['email'], $v['phone'], $v['topic'], $product['id'] ?? null, $product['name'] ?? '', $v['message'], $page, ip_hash(), Forms::line($_SERVER['HTTP_USER_AGENT'] ?? '', 255)]);
$id = (int) db()->lastInsertId();

$about = $product['name'] ?? Forms::TOPICS[$v['topic']];
$label = $form === 'quote' ? 'Quote request' : 'Contact form';
$sent = Mailer::toBusiness("[AEMC] $label: $about — {$v['name']}", [
    'Form' => $label, $form === 'quote' ? 'Product' : 'Question type' => $about, 'Name' => $v['name'], 'Email' => $v['email'], 'Phone' => $v['phone'] ?: '(not given)',
    'Message' => "\n" . $v['message'], 'Page' => $page ?: '(unknown)', 'Sent' => Mailer::phoenixTime(),
], $v['email'], $v['name']);
if ($sent) {
    db()->prepare('UPDATE enquiries SET mail_sent = 1 WHERE id = ?')->execute([$id]);
}
json_out(['ok' => true]);
