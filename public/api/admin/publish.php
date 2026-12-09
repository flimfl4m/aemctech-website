<?php
declare(strict_types=1);
require dirname(__DIR__) . '/bootstrap.php';

allow_methods('POST');
Auth::begin();
Auth::need();
Auth::audit('republish');
Admin::published(['status' => Publisher::status()]);
