<?php
// api/register.php
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Método não permitido', 405);

$body  = jsonBody();
$name  = trim(param($body, 'name', ''));
$email = strtolower(trim(param($body, 'email', '')));
$pass  = param($body, 'password', '');
$role  = param($body, 'role', 'aluno');

if (!$name || !$email || !$pass)        jsonError('Preencha todos os campos');
if (strlen($pass) < 6)                  jsonError('Senha deve ter mínimo 6 caracteres');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) jsonError('Email inválido');
if (!in_array($role, ['aluno','professor'], true)) $role = 'aluno';

$pdo = db();

$chk = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$chk->execute([$email]);
if ($chk->fetch()) jsonError('Email já cadastrado');

$id   = uid();
$hash = password_hash($pass, PASSWORD_BCRYPT);
$today = date('Y-m-d');

$pdo->prepare(
    'INSERT INTO users (id, name, email, password, role, xp, level, streak, last_login, quizzes_completed, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 1, 1, ?, 0, NOW())'
)->execute([$id, $name, $email, $hash, $role, $today]);

$user = [
    'id'               => $id,
    'name'             => $name,
    'email'            => $email,
    'role'             => $role,
    'xp'               => 0,
    'level'            => 1,
    'streak'           => 1,
    'last_login'       => $today,
    'quizzes_completed'=> 0,
    'badges'           => [],
    'created_at'       => date('Y-m-d H:i:s'),
];

startSession();
$_SESSION['user'] = $user;

jsonOut(['user' => $user], 201);
