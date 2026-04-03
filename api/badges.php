<?php
// api/badges.php — Lista badges e ranking
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

requireAuth();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') jsonError('Método não suportado', 405);

$type = $_GET['type'] ?? 'badges';

if ($type === 'ranking') {
    $stmt = $pdo->query(
        'SELECT id, name, xp, level, streak, quizzes_completed FROM users
         WHERE role = "aluno" ORDER BY xp DESC LIMIT 100'
    );
    $alunos = $stmt->fetchAll();
    foreach ($alunos as &$u) {
        $b = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id = ?');
        $b->execute([$u['id']]);
        $u['badges']            = array_column($b->fetchAll(), 'badge_id');
        $u['xp']                = (int)$u['xp'];
        $u['level']             = (int)$u['level'];
        $u['streak']            = (int)$u['streak'];
        $u['quizzes_completed'] = (int)$u['quizzes_completed'];
    }
    unset($u);
    jsonOut(['ranking' => array_values($alunos)]);
}

// Default: all badge definitions + user's earned
$userId = $_GET['user_id'] ?? currentUser()['id'];
$stmt   = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id = ?');
$stmt->execute([$userId]);
$earned = array_column($stmt->fetchAll(), 'badge_id');

jsonOut([
    'badges' => badgesConfig(),
    'earned' => $earned,
]);
