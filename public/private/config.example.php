<?php
// public/private/config.example.php: the shape. Copy it to private/config.php on each server and fill in that server's values.
return [
  'db' => ['host' => 'localhost', 'port' => 3306, 'name' => 'DATABASE-NAME', 'user' => 'DATABASE-USER', 'password' => 'DATABASE-PASSWORD'],
  'mail' => ['to' => 'OWNER-EMAIL', 'from' => 'website@DOMAIN', 'from_name' => 'BUSINESS-NAME'],
  'site_url' => 'https://DOMAIN',
];
