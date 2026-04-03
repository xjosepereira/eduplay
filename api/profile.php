<?php
// api/profile.php — Editar perfil do usuário logado
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth = requireAuth();
$pdo  = db();

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') jsonError('Método não suportado', 405);

$body  = jsonBody();
$name  = trim(param($body, 'name', ''));
$email = strtolower(trim(param($body, 'email', '')));
$pass  = param($body, 'password', '');

if (!$name || !$email)                   jsonError('Nome e email obrigatórios');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) jsonError('Email inválido');

$chk = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
$chk->execute([$email, $auth['id']]);
if ($chk->fetch()) jsonError('Email já em uso');

if ($pass && strlen($pass) >= 6) {
    $hash = password_hash($pass, PASSWORD_BCRYPT);
    $pdo->prepare('UPDATE users SET name=?,email=?,password=? WHERE id=?')
        ->execute([$name, $email, $hash, $auth['id']]);
} else {
    $pdo->prepare('UPDATE users SET name=?,email=? WHERE id=?')
        ->execute([$name, $email, $auth['id']]);
}

// Refresh session
startSession();
$_SESSION['user']['name']  = $name;
$_SESSION['user']['email'] = $email;

jsonOut(['ok' => true, 'name' => $name, 'email' => $email]);
