<?php
// api/login.php
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Método não permitido', 405);

$body  = jsonBody();
$email = strtolower(trim(param($body, 'email', '')));
$pass  = param($body, 'password', '');

if (!$email || !$pass) jsonError('Preencha todos os campos');

$pdo  = db();
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($pass, $user['password'])) {
    jsonError('Email ou senha incorretos');
}

// Update streak
$today    = date('Y-m-d');
$lastLogin = $user['last_login'];
$streak    = (int)$user['streak'];

if ($lastLogin === null) {
    $streak = 1;
} elseif ($lastLogin !== $today) {
    $yesterday = date('Y-m-d', strtotime('-1 day'));
    $streak = ($lastLogin === $yesterday) ? $streak + 1 : 1;
}

$pdo->prepare('UPDATE users SET streak = ?, last_login = ? WHERE id = ?')
    ->execute([$streak, $today, $user['id']]);

$user['streak']     = $streak;
$user['last_login'] = $today;

// Fetch badges
$badgeStmt = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id = ?');
$badgeStmt->execute([$user['id']]);
$user['badges'] = array_column($badgeStmt->fetchAll(), 'badge_id');

startSession();
$_SESSION['user'] = sanitizeUser($user);

jsonOut(['user' => $_SESSION['user']]);

function sanitizeUser(array $u): array {
    unset($u['password']);
    $u['xp']    = (int)$u['xp'];
    $u['level'] = (int)$u['level'];
    $u['streak']= (int)$u['streak'];
    $u['quizzes_completed'] = (int)$u['quizzes_completed'];
    return $u;
}
