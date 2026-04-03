<?php
// api/quizzes.php
require_once __DIR__ . '/../config/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$auth   = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];
$pdo    = db();

// ─── Helpers ──────────────────────────────────────────────────

function fetchQuizWithQuestions(PDO $pdo, string $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM quizzes WHERE id = ?');
    $stmt->execute([$id]);
    $quiz = $stmt->fetch();
    if (!$quiz) return null;
    $quiz['questions'] = fetchQuestions($pdo, $id);
    return $quiz;
}

function fetchQuestions(PDO $pdo, string $quizId): array
{
    $stmt = $pdo->prepare(
        'SELECT id, sort_order, text, option_a, option_b, option_c, option_d, correct_index
         FROM questions WHERE quiz_id = ? ORDER BY sort_order ASC'
    );
    $stmt->execute([$quizId]);
    return array_map(fn($q) => [
        'id'      => $q['id'],
        'text'    => $q['text'],
        'options' => [$q['option_a'], $q['option_b'], $q['option_c'], $q['option_d']],
        'correct' => (int)$q['correct_index'],
    ], $stmt->fetchAll());
}

function saveQuestions(PDO $pdo, string $quizId, array $questions): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO questions (id,quiz_id,sort_order,text,option_a,option_b,option_c,option_d,correct_index)
         VALUES (?,?,?,?,?,?,?,?,?)'
    );
    foreach ($questions as $i => $q) {
        $opts = $q['options'] ?? ['', '', '', ''];
        $stmt->execute([
            uid(), $quizId, $i,
            $q['text']    ?? '',
            $opts[0] ?? '', $opts[1] ?? '', $opts[2] ?? '', $opts[3] ?? '',
            (int)($q['correct'] ?? 0),
        ]);
    }
}

// ── GET ───────────────────────────────────────────────────────
if ($method === 'GET') {
    $quizId   = $_GET['id']        ?? null;
    $courseId = $_GET['course_id'] ?? null;

    // Buscar quiz específico com questões
    if ($quizId) {
        $quiz = fetchQuizWithQuestions($pdo, $quizId);
        if (!$quiz) jsonError('Quiz não encontrado', 404);
        jsonOut($quiz);
    }

    // Buscar quizzes por curso (alunos e professores)
    if ($courseId) {
        $stmt = $pdo->prepare('SELECT * FROM quizzes WHERE course_id = ? ORDER BY created_at ASC');
        $stmt->execute([$courseId]);
    } else {
        // Admin e aluno veem todos; professor vê só os próprios na tela de quizzes
        // (o filtro por created_by é feito no JS quando necessário)
        $stmt = $pdo->query('SELECT * FROM quizzes ORDER BY created_at ASC');
    }

    $quizzes = $stmt->fetchAll();
    foreach ($quizzes as &$q) {
        $q['questions'] = fetchQuestions($pdo, $q['id']);
    }
    unset($q);
    jsonOut($quizzes);
}

// ── POST — criar quiz + questões ─────────────────────────────
if ($method === 'POST') {
    requireRole('professor', 'admin');
    $body      = jsonBody();
    $title     = trim(param($body, 'title', ''));
    $courseId  = param($body, 'course_id', '');
    $questions = param($body, 'questions', []);

    if (!$title)               jsonError('Título obrigatório');
    if (count($questions) < 1) jsonError('Adicione pelo menos 1 questão');

    $id = uid();
    $pdo->prepare(
        'INSERT INTO quizzes (id,title,course_id,created_by,created_at) VALUES (?,?,?,?,NOW())'
    )->execute([$id, $title, $courseId ?: null, $auth['id']]);

    saveQuestions($pdo, $id, $questions);
    jsonOut(fetchQuizWithQuestions($pdo, $id), 201);
}

// ── PUT — editar quiz + questões ─────────────────────────────
if ($method === 'PUT') {
    requireRole('professor', 'admin');
    $quizId = $_GET['id'] ?? '';
    if (!$quizId) jsonError('ID obrigatório');

    $body      = jsonBody();
    $title     = trim(param($body, 'title', ''));
    $courseId  = param($body, 'course_id', '');
    $questions = param($body, 'questions', []);

    if (!$title) jsonError('Título obrigatório');

    $pdo->prepare('UPDATE quizzes SET title=?,course_id=? WHERE id=?')
        ->execute([$title, $courseId ?: null, $quizId]);

    $pdo->prepare('DELETE FROM questions WHERE quiz_id=?')->execute([$quizId]);
    saveQuestions($pdo, $quizId, $questions);

    jsonOut(fetchQuizWithQuestions($pdo, $quizId));
}

// ── DELETE ────────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireRole('professor', 'admin');
    $quizId = $_GET['id'] ?? '';
    if (!$quizId) jsonError('ID obrigatório');
    $pdo->prepare('DELETE FROM quizzes WHERE id=?')->execute([$quizId]);
    jsonOut(['ok' => true]);
}

jsonError('Método não suportado', 405);
