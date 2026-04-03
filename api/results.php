<?php
// api/results.php — Salvar resultado + XP + badges
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth   = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];
$pdo    = db();

// ── GET ──────────────────────────────────────────────────────
if ($method === 'GET') {

    // GET /api/results.php?all=1 — admin/professor vê todos
    if (isset($_GET['all'])) {
        requireRole('admin', 'professor');
        $stmt = $pdo->query(
            'SELECT r.*, u.name as user_name, q.title as quiz_title
             FROM results r
             JOIN users u ON u.id = r.user_id
             JOIN quizzes q ON q.id = r.quiz_id
             ORDER BY r.created_at DESC LIMIT 500'
        );
        $rows = $stmt->fetchAll();
        foreach ($rows as &$r) {
            $r['correct']   = (int)$r['correct'];
            $r['total']     = (int)$r['total'];
            $r['xp_earned'] = (int)$r['xp_earned'];
        }
        jsonOut($rows);
    }

    // GET /api/results.php?quiz_id=xxx ou ?user_id=xxx
    $quizId = $_GET['quiz_id'] ?? null;
    $userId = $_GET['user_id'] ?? $auth['id'];

    if ($userId !== $auth['id'] && !in_array($auth['role'], ['admin', 'professor'], true)) {
        $userId = $auth['id'];
    }

    if ($quizId) {
        $stmt = $pdo->prepare(
            'SELECT r.*, u.name as user_name FROM results r
             JOIN users u ON u.id = r.user_id
             WHERE r.quiz_id = ? ORDER BY r.created_at DESC'
        );
        $stmt->execute([$quizId]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT r.*, q.title as quiz_title, q.course_id FROM results r
             JOIN quizzes q ON q.id = r.quiz_id
             WHERE r.user_id = ? ORDER BY r.created_at DESC'
        );
        $stmt->execute([$userId]);
    }

    $rows = $stmt->fetchAll();
    foreach ($rows as &$r) {
        $r['correct']   = (int)$r['correct'];
        $r['total']     = (int)$r['total'];
        $r['xp_earned'] = (int)$r['xp_earned'];
    }
    jsonOut($rows);
}

// ── POST — submit quiz result ─────────────────────────────────
if ($method === 'POST') {
    requireRole('aluno');

    $body    = jsonBody();
    $quizId  = param($body, 'quiz_id', '');
    $correct = (int)param($body, 'correct', 0);
    $total   = (int)param($body, 'total', 0);
    $perfect = (bool)param($body, 'perfect', false);

    if (!$quizId || $total < 1) jsonError('Dados inválidos');

    $xpCfg    = xpConfig();
    $xpEarned = $correct * $xpCfg['correct']
              + $xpCfg['complete']
              + ($perfect ? $xpCfg['perfect'] : 0);

    // Salvar resultado
    $resultId = uid();
    $pdo->prepare(
        'INSERT INTO results (id,user_id,quiz_id,correct,total,xp_earned,created_at)
         VALUES (?,?,?,?,?,?,NOW())'
    )->execute([$resultId, $auth['id'], $quizId, $correct, $total, $xpEarned]);

    // Buscar dados atuais
    $userStmt = $pdo->prepare('SELECT xp, level, streak, quizzes_completed FROM users WHERE id=?');
    $userStmt->execute([$auth['id']]);
    $user = $userStmt->fetch();

    $prevLevel = (int)$user['level'];
    $newXp     = (int)$user['xp'] + $xpEarned;
    $newLevel  = getLevelInfo($newXp)['level'];
    $newCount  = (int)$user['quizzes_completed'] + 1;

    $pdo->prepare('UPDATE users SET xp=?,level=?,quizzes_completed=? WHERE id=?')
        ->execute([$newXp, $newLevel, $newCount, $auth['id']]);

    // Badges
    $newBadges = checkBadges($pdo, $auth['id'], $newXp, $newLevel, (int)$user['streak'], $newCount, $perfect);

    // Refresh sessão
    $sStmt = $pdo->prepare(
        'SELECT id,name,email,role,xp,level,streak,last_login,quizzes_completed,created_at FROM users WHERE id=?'
    );
    $sStmt->execute([$auth['id']]);
    $fresh = $sStmt->fetch();
    $fresh['xp']                = (int)$fresh['xp'];
    $fresh['level']             = (int)$fresh['level'];
    $fresh['streak']            = (int)$fresh['streak'];
    $fresh['quizzes_completed'] = (int)$fresh['quizzes_completed'];

    $bStmt = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id=?');
    $bStmt->execute([$auth['id']]);
    $fresh['badges'] = array_column($bStmt->fetchAll(), 'badge_id');

    startSession();
    $_SESSION['user'] = $fresh;

    jsonOut([
        'result_id'  => $resultId,
        'xp_earned'  => $xpEarned,
        'new_xp'     => (int)$fresh['xp'],
        'new_level'  => (int)$fresh['level'],
        'level_up'   => (int)$fresh['level'] > $prevLevel,
        'new_badges' => $newBadges,
        'user'       => $fresh,
    ]);
}

jsonError('Método não suportado', 405);

// ─── Badge engine ─────────────────────────────────────────────
function checkBadges(PDO $pdo, string $uid, int $xp, int $level, int $streak, int $quizCount, bool $perfect): array
{
    $stmt = $pdo->prepare('SELECT badge_id FROM user_badges WHERE user_id=?');
    $stmt->execute([$uid]);
    $earned = array_column($stmt->fetchAll(), 'badge_id');

    $candidates = [];
    if ($quizCount >= 1)   $candidates[] = 'first_quiz';
    if ($streak    >= 3)   $candidates[] = 'streak_3';
    if ($streak    >= 7)   $candidates[] = 'streak_7';
    if ($streak    >= 30)  $candidates[] = 'streak_30';
    if ($quizCount >= 5)   $candidates[] = 'quiz_5';
    if ($quizCount >= 20)  $candidates[] = 'quiz_20';
    if ($level     >= 5)   $candidates[] = 'level_5';
    if ($level     >= 10)  $candidates[] = 'level_10';
    if ($xp        >= 1000)$candidates[] = 'xp_1000';
    if ($perfect)          $candidates[] = 'perfect_score';

    $newBadges = [];
    $ins    = $pdo->prepare('INSERT IGNORE INTO user_badges (user_id,badge_id,earned_at) VALUES (?,?,NOW())');
    $badges = badgesConfig();

    foreach ($candidates as $bid) {
        if (!in_array($bid, $earned, true)) {
            $ins->execute([$uid, $bid]);
            $newBadges[] = $bid;
            $bdg = current(array_filter($badges, fn($b) => $b['id'] === $bid));
            if ($bdg && $bdg['xp'] > 0) {
                $pdo->prepare('UPDATE users SET xp = xp + ? WHERE id=?')
                    ->execute([$bdg['xp'], $uid]);
            }
        }
    }
    return $newBadges;
}
