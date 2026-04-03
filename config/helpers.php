<?php
// ============================================================
// config/helpers.php — Helpers compartilhados
// ============================================================

require_once __DIR__ . '/database.php';

// ─── Session ────────────────────────────────────────────────
function startSession(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'secure'   => false,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function currentUser(): ?array {
    startSession();
    return $_SESSION['user'] ?? null;
}

function requireAuth(): array {
    $u = currentUser();
    if (!$u) jsonError('Não autenticado', 401);
    return $u;
}

function requireRole(string ...$roles): array {
    $u = requireAuth();
    if (!in_array($u['role'], $roles, true)) jsonError('Acesso negado', 403);
    return $u;
}

// ─── Response ───────────────────────────────────────────────
function jsonOut(mixed $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $msg, int $code = 400): void {
    jsonOut(['error' => $msg], $code);
}

// ─── Input ──────────────────────────────────────────────────
function jsonBody(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function param(array $data, string $key, mixed $default = null): mixed {
    return $data[$key] ?? $default;
}

// ─── Gamification constants ──────────────────────────────────
function xpConfig(): array {
    return ['correct' => 10, 'complete' => 20, 'perfect' => 50];
}

function levelsConfig(): array {
    return [
        ['level'=>1,  'xp'=>0,    'title'=>'Iniciante',     'color'=>'#94a3b8'],
        ['level'=>2,  'xp'=>100,  'title'=>'Aprendiz',      'color'=>'#6366f1'],
        ['level'=>3,  'xp'=>250,  'title'=>'Explorador',    'color'=>'#8b5cf6'],
        ['level'=>4,  'xp'=>500,  'title'=>'Estudante',     'color'=>'#06b6d4'],
        ['level'=>5,  'xp'=>800,  'title'=>'Dedicado',      'color'=>'#10b981'],
        ['level'=>6,  'xp'=>1200, 'title'=>'Avançado',      'color'=>'#f59e0b'],
        ['level'=>7,  'xp'=>1700, 'title'=>'Expert',        'color'=>'#ef4444'],
        ['level'=>8,  'xp'=>2300, 'title'=>'Mestre',        'color'=>'#ec4899'],
        ['level'=>9,  'xp'=>3000, 'title'=>'Grão-Mestre',   'color'=>'#f97316'],
        ['level'=>10, 'xp'=>4000, 'title'=>'Lendário',      'color'=>'#fbbf24'],
    ];
}

function badgesConfig(): array {
    return [
        ['id'=>'first_quiz',   'icon'=>'🎯', 'name'=>'Primeiro Quiz',     'desc'=>'Complete seu primeiro quiz',        'xp'=>50],
        ['id'=>'streak_3',     'icon'=>'🔥', 'name'=>'Em Chamas',         'desc'=>'3 dias seguidos de estudo',         'xp'=>30],
        ['id'=>'streak_7',     'icon'=>'💫', 'name'=>'Semana Perfeita',   'desc'=>'7 dias seguidos de estudo',         'xp'=>75],
        ['id'=>'streak_30',    'icon'=>'⚡', 'name'=>'Mês Dedicado',      'desc'=>'30 dias seguidos de estudo',        'xp'=>200],
        ['id'=>'quiz_5',       'icon'=>'📚', 'name'=>'Curioso',           'desc'=>'Complete 5 quizzes',                'xp'=>40],
        ['id'=>'quiz_20',      'icon'=>'🎓', 'name'=>'Estudante Assíduo', 'desc'=>'Complete 20 quizzes',               'xp'=>100],
        ['id'=>'level_5',      'icon'=>'⭐', 'name'=>'Meio do Caminho',   'desc'=>'Alcance o nível 5',                 'xp'=>60],
        ['id'=>'level_10',     'icon'=>'👑', 'name'=>'Lendário',          'desc'=>'Alcance o nível 10',                'xp'=>300],
        ['id'=>'xp_1000',      'icon'=>'💎', 'name'=>'Milionário de XP',  'desc'=>'Acumule 1000 XP',                  'xp'=>80],
        ['id'=>'perfect_score','icon'=>'🏆', 'name'=>'Nota Máxima',       'desc'=>'Acerte todas as questões de um quiz','xp'=>60],
    ];
}

function getLevelInfo(int $xp): array {
    $levels = levelsConfig();
    $info = $levels[0];
    foreach ($levels as $l) {
        if ($xp >= $l['xp']) $info = $l;
    }
    return $info;
}

// ─── ID Generator ───────────────────────────────────────────
function uid(): string {
    return base_convert(microtime(true) * 1000, 10, 36) . bin2hex(random_bytes(4));
}
