<?php
// api/users.php — CRUD de usuários (admin/prof)
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth   = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];
$pdo    = db();

// ── GET /api/users.php?role=professor|aluno|all ──────────────
if ($method === 'GET') {
    requireRole('admin','professor');
    $role = $_GET['role'] ?? 'all';
    if ($role === 'all') {
        $stmt = $pdo->query('SELECT id,name,email,role,xp,level,streak,last_login,quizzes_completed,created_at FROM users ORDER BY created_at ASC');
    } else {
        $stmt = $pdo->prepare('SELECT id,name,email,role,xp,level,streak,last_login,quizzes_completed,created_at FROM users WHERE role = ? ORDER BY xp DESC');
        $stmt->execute([$role]);
    }
    $users = $stmt->fetchAll();

    // attach badges
    foreach ($users as &$u) {
        $b = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id = ?');
        $b->execute([$u['id']]);
        $u['badges']            = array_column($b->fetchAll(), 'badge_id');
        $u['xp']                = (int)$u['xp'];
        $u['level']             = (int)$u['level'];
        $u['streak']            = (int)$u['streak'];
        $u['quizzes_completed'] = (int)$u['quizzes_completed'];
    }
    unset($u);

    jsonOut($users);
}

// ── POST /api/users.php — create professor (admin only) ──────
if ($method === 'POST') {
    requireRole('admin');
    $body  = jsonBody();
    $name  = trim(param($body,'name',''));
    $email = strtolower(trim(param($body,'email','')));
    $pass  = param($body,'password','');

    if (!$name || !$email || !$pass) jsonError('Dados incompletos');
    if (strlen($pass) < 6)           jsonError('Senha muito curta');

    $chk = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $chk->execute([$email]);
    if ($chk->fetch()) jsonError('Email já cadastrado');

    $id   = uid();
    $hash = password_hash($pass, PASSWORD_BCRYPT);
    $pdo->prepare(
        'INSERT INTO users (id,name,email,password,role,xp,level,streak,quizzes_completed,created_at)
         VALUES (?,?,?,?,"professor",0,1,0,0,NOW())'
    )->execute([$id,$name,$email,$hash]);

    jsonOut(['id'=>$id,'name'=>$name,'email'=>$email,'role'=>'professor'], 201);
}

// ── PUT /api/users.php?id=xxx — update ───────────────────────
if ($method === 'PUT') {
    requireRole('admin');
    $id   = $_GET['id'] ?? '';
    if (!$id) jsonError('ID obrigatório');

    $body  = jsonBody();
    $name  = trim(param($body,'name',''));
    $email = strtolower(trim(param($body,'email','')));
    $pass  = param($body,'password','');

    if (!$name || !$email) jsonError('Dados incompletos');

    $chk = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
    $chk->execute([$email,$id]);
    if ($chk->fetch()) jsonError('Email já em uso');

    if ($pass && strlen($pass) >= 6) {
        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $pdo->prepare('UPDATE users SET name=?,email=?,password=? WHERE id=?')->execute([$name,$email,$hash,$id]);
    } else {
        $pdo->prepare('UPDATE users SET name=?,email=? WHERE id=?')->execute([$name,$email,$id]);
    }
    jsonOut(['ok'=>true]);
}

// ── DELETE /api/users.php?id=xxx ─────────────────────────────
if ($method === 'DELETE') {
    requireRole('admin');
    $id = $_GET['id'] ?? '';
    if (!$id) jsonError('ID obrigatório');
    $pdo->prepare('DELETE FROM users WHERE id = ? AND role != "admin"')->execute([$id]);
    jsonOut(['ok'=>true]);
}

jsonError('Método não suportado', 405);
