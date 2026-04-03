<?php
// api/progress.php — Progresso do aluno por curso
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth = requireAuth();
$pdo  = db();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') jsonError('Método não suportado', 405);

$userId = $_GET['user_id'] ?? $auth['id'];
if ($userId !== $auth['id'] && !in_array($auth['role'], ['admin','professor'], true)) {
    $userId = $auth['id'];
}

// Courses
$courses = $pdo->query('SELECT * FROM courses ORDER BY created_at ASC')->fetchAll();

// Quizzes
$quizzes = $pdo->query('SELECT id, course_id FROM quizzes')->fetchAll();

// Results for user
$rStmt = $pdo->prepare('SELECT quiz_id, correct, total, xp_earned, created_at FROM results WHERE user_id = ? ORDER BY created_at DESC');
$rStmt->execute([$userId]);
$results = $rStmt->fetchAll();

// Build progress per course
$progress = [];
foreach ($courses as $c) {
    $cQuizzes = array_filter($quizzes, fn($q) => $q['course_id'] === $c['id']);
    $cIds     = array_column($cQuizzes, 'id');
    $cResults = array_filter($results, fn($r) => in_array($r['quiz_id'], $cIds, true));

    $total    = count($cIds);
    $done     = count(array_unique(array_column(array_values($cResults), 'quiz_id')));
    $pct      = $total > 0 ? round(($done / $total) * 100) : 0;

    $progress[] = [
        'course_id'    => $c['id'],
        'course_name'  => $c['name'],
        'emoji'        => $c['emoji'],
        'total_quizzes'=> $total,
        'done'         => $done,
        'pct'          => $pct,
    ];
}

jsonOut([
    'progress' => $progress,
    'results'  => array_values($results),
]);
