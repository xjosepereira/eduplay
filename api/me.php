<?php
// api/me.php — Retorna usuário da sessão atual
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

startSession();
$user = currentUser();

if (!$user) {
    jsonOut(['authenticated' => false]);
}

// Refresh fresh data from DB
$pdo  = db();
$stmt = $pdo->prepare('SELECT id,name,email,role,xp,level,streak,last_login,quizzes_completed,created_at FROM users WHERE id=?');
$stmt->execute([$user['id']]);
$fresh = $stmt->fetch();

if (!$fresh) {
    session_destroy();
    jsonOut(['authenticated' => false]);
}

$fresh['xp']                = (int)$fresh['xp'];
$fresh['level']             = (int)$fresh['level'];
$fresh['streak']            = (int)$fresh['streak'];
$fresh['quizzes_completed'] = (int)$fresh['quizzes_completed'];

$bStmt = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id=?');
$bStmt->execute([$fresh['id']]);
$fresh['badges'] = array_column($bStmt->fetchAll(), 'badge_id');

$_SESSION['user'] = $fresh;
jsonOut(['authenticated' => true, 'user' => $fresh]);
