<?php
// api/logout.php
require_once __DIR__ . '/../config/helpers.php';
startSession();
$_SESSION = [];
session_destroy();
jsonOut(['ok' => true]);
