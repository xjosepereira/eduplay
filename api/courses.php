<?php
// api/courses.php
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth   = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];
$pdo    = db();

// ── GET ──────────────────────────────────────────────────────
if ($method === 'GET') {
    $stmt = $pdo->query('SELECT * FROM courses ORDER BY created_at ASC');
    jsonOut($stmt->fetchAll());
}

// ── POST ─────────────────────────────────────────────────────
if ($method === 'POST') {
    requireRole('admin','professor');
    $body  = jsonBody();
    $name  = trim(param($body,'name',''));
    $desc  = trim(param($body,'description',''));
    $emoji = trim(param($body,'emoji','📚'));
    if (!$name) jsonError('Nome obrigatório');

    $id = uid();
    $pdo->prepare(
        'INSERT INTO courses (id,name,description,emoji,created_by,created_at) VALUES (?,?,?,?,?,NOW())'
    )->execute([$id,$name,$desc,$emoji,$auth['id']]);

    jsonOut(['id'=>$id,'name'=>$name,'description'=>$desc,'emoji'=>$emoji,'created_by'=>$auth['id'],'created_at'=>date('Y-m-d H:i:s')], 201);
}

// ── PUT ──────────────────────────────────────────────────────
if ($method === 'PUT') {
    requireRole('admin','professor');
    $id    = $_GET['id'] ?? '';
    if (!$id) jsonError('ID obrigatório');
    $body  = jsonBody();
    $name  = trim(param($body,'name',''));
    $desc  = trim(param($body,'description',''));
    $emoji = trim(param($body,'emoji','📚'));
    if (!$name) jsonError('Nome obrigatório');

    $pdo->prepare('UPDATE courses SET name=?,description=?,emoji=? WHERE id=?')
        ->execute([$name,$desc,$emoji,$id]);
    jsonOut(['ok'=>true]);
}

// ── DELETE ───────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireRole('admin');
    $id = $_GET['id'] ?? '';
    if (!$id) jsonError('ID obrigatório');
    // quizzes/questions cascade via FK
    $pdo->prepare('DELETE FROM courses WHERE id=?')->execute([$id]);
    jsonOut(['ok'=>true]);
}

jsonError('Método não suportado', 405);
