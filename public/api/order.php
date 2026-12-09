<?php
// An order request. The server prices it; nothing is charged.
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

[$in, $dry] = Forms::open();
$err = [];
$v = Forms::person($in, $err);
$v['phone'] = Forms::phone($in, $err, true);
foreach (['company' => [0, 120], 'address1' => [2, 150], 'address2' => [0, 150], 'city' => [1, 100], 'region' => [1, 100], 'postal_code' => [2, 20]] as $f => [$min, $max]) {
    $v[$f] = Forms::text($in, $f, $err, $min, $max, false);
}
$v['notes'] = Forms::text($in, 'notes', $err, 0, 2000, true);
$v['country'] = is_string($in['country'] ?? null) ? $in['country'] : '';
if (!isset(Orders::COUNTRIES[$v['country']])) {
    $err['country'] = $v['country'] === '' ? 'required' : 'invalid';
}
$items = Orders::readItems($in['items'] ?? null);
if ($items === null) {
    $err['items'] = 'invalid';
}
Forms::consent($in, $err);
Forms::gate($in, $err, $dry, 'order', [[5, 3600], [15, 86400]], static function () use ($items, $in): void {
    Orders::priceOrStop($items, $in['expected_subtotal_cents'] ?? null);
});
$order = Orders::place($v, $items, $in['expected_subtotal_cents'] ?? null);
json_out(['ok' => true, 'number' => $order['number'], 'items' => $order['items'], 'subtotal_cents' => $order['subtotal_cents']]);
