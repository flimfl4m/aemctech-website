<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

$method = Auth::begin();
Auth::need(true);
if ($method === 'POST') {
    $in = read_input();
    $m = Admin::int($in['enquiry_retention_months'] ?? -1);
    if (!is_numeric($in['enquiry_retention_months'] ?? null) || $m > 120) {
        Admin::errors(['enquiry_retention_months' => 'invalid']);
    }
    set_setting('enquiry_retention_months', (string) $m);
    Auth::audit('settings', '', null, ['enquiry_retention_months' => $m]);
}
json_out(['ok' => true, 'enquiry_retention_months' => (int) setting('enquiry_retention_months', '24'), 'mail_to' => (string) (config()['mail']['to'] ?? ''), 'mail_from' => (string) (config()['mail']['from'] ?? '')]);
