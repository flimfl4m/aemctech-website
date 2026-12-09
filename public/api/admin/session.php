<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

// GET: who is signed in. POST: login, logout.
if (Auth::begin() === 'GET') {
    $s = Auth::current();
    json_out($s ? ['ok' => true, 'user' => Auth::publicUser($s), 'csrf' => $s['csrf_token']] : ['ok' => true, 'user' => null, 'setup' => Auth::setupNeeded()]);
}
$in = read_input();
switch ($in['action'] ?? '') {
    case 'login':
        $s = Auth::login(is_string($in['email'] ?? null) ? $in['email'] : '', is_string($in['password'] ?? null) ? $in['password'] : '');
        json_out(['ok' => true, 'user' => Auth::publicUser($s), 'csrf' => $s['csrf_token']]);
        // no break: json_out exits
    case 'logout':
        Auth::need(false, true);
        Auth::audit('logout', 'user', Auth::id());
        Auth::close();
        Auth::cookie('', 1);
        json_out(['ok' => true]);
}
Admin::fail('action');
