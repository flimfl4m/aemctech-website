<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

allow_methods('GET');
Auth::begin();
Auth::need();
json_out(Admin::page('a.id, a.action, a.entity, a.entity_id, a.detail, a.created_at, u.name', 'audit_log a LEFT JOIN admin_users u ON u.id = a.user_id', [], 'a.id DESC'));
