/* ============================================================
   EduPlay — API Layer 
   ============================================================ */

// Detecta o base path automaticamente — funciona em / ou /eduplay/ ou qualquer subdir
const BASE_URL = (() => {
  for (const s of document.querySelectorAll('script[src]')) {
    if (s.src.includes('app.js'))
      return s.src.replace(/\/assets\/js\/app\.js.*$/, '');
  }
  return '';
})();

const API = {
  async get(url)        { return _req('GET',    url); },
  async post(url, body) { return _req('POST',   url, body); },
  async put(url,  body) { return _req('PUT',    url, body); },
  async del(url)        { return _req('DELETE', url); },
};

async function _req(method, url, body = null) {
  // Prefixa BASE_URL em paths /api/... para funcionar em subdiretório
  const fullUrl = url.startsWith('/') ? BASE_URL + url : url;
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(fullUrl, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erro desconhecido');
  return data;
}

/* ============================================================
   GAMIFICATION CONFIG (idêntico ao original)
   ============================================================ */
const LEVELS = [
  {level:1,  xp:0,    title:'Iniciante',     color:'#94a3b8'},
  {level:2,  xp:100,  title:'Aprendiz',      color:'#6366f1'},
  {level:3,  xp:250,  title:'Explorador',    color:'#8b5cf6'},
  {level:4,  xp:500,  title:'Estudante',     color:'#06b6d4'},
  {level:5,  xp:800,  title:'Dedicado',      color:'#10b981'},
  {level:6,  xp:1200, title:'Avançado',      color:'#f59e0b'},
  {level:7,  xp:1700, title:'Expert',        color:'#ef4444'},
  {level:8,  xp:2300, title:'Mestre',        color:'#ec4899'},
  {level:9,  xp:3000, title:'Grão-Mestre',   color:'#f97316'},
  {level:10, xp:4000, title:'Lendário',      color:'#fbbf24'},
];

const BADGES = [
  {id:'first_quiz',    icon:'🎯', name:'Primeiro Quiz',     desc:'Complete seu primeiro quiz',         xp:50},
  {id:'streak_3',      icon:'🔥', name:'Em Chamas',         desc:'3 dias seguidos de estudo',          xp:30},
  {id:'streak_7',      icon:'💫', name:'Semana Perfeita',   desc:'7 dias seguidos de estudo',          xp:75},
  {id:'streak_30',     icon:'⚡', name:'Mês Dedicado',      desc:'30 dias seguidos de estudo',         xp:200},
  {id:'quiz_5',        icon:'📚', name:'Curioso',           desc:'Complete 5 quizzes',                 xp:40},
  {id:'quiz_20',       icon:'🎓', name:'Estudante Assíduo', desc:'Complete 20 quizzes',                xp:100},
  {id:'level_5',       icon:'⭐', name:'Meio do Caminho',   desc:'Alcance o nível 5',                  xp:60},
  {id:'level_10',      icon:'👑', name:'Lendário',          desc:'Alcance o nível 10',                 xp:300},
  {id:'xp_1000',       icon:'💎', name:'Milionário de XP',  desc:'Acumule 1000 XP',                    xp:80},
  {id:'perfect_score', icon:'🏆', name:'Nota Máxima',       desc:'Acerte todas as questões de um quiz', xp:60},
];

const XP          = { CORRECT: 10, COMPLETE: 20, PERFECT: 50 };
const COURSE_EMOJIS = ['📐','📖','🔬','🏛️','🎨','🎵','💻','🌍','⚗️','🏃'];
const AVATAR_COLORS = 6;

/* ============================================================
   LEVEL HELPERS
   ============================================================ */
function getLevelInfo(xp) {
  let info = LEVELS[0];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].xp) { info = LEVELS[i]; break; }
  }
  return info;
}
function getNextLevel(xp) {
  for (let i = 0; i < LEVELS.length; i++) {
    if (LEVELS[i].xp > xp) return LEVELS[i];
  }
  return null;
}
function getLevelProgress(xp) {
  const cur = getLevelInfo(xp);
  const nxt = getNextLevel(xp);
  if (!nxt) return 100;
  return Math.round(((xp - cur.xp) / (nxt.xp - cur.xp)) * 100);
}

/* ============================================================
   AUTH STATE
   ============================================================ */
let currentUser = null;

async function doLogin() {
  const email = V('login-email').trim().toLowerCase();
  const pass  = V('login-password');
  if (!email || !pass) return notify('Preencha todos os campos', 'error');
  try {
    const data = await API.post('/api/login.php', { email, password: pass });
    currentUser = data.user;
    bootApp();
  } catch(e) {
    notify(e.message, 'error');
  }
}

async function doRegister() {
  const name  = V('reg-name').trim();
  const email = V('reg-email').trim().toLowerCase();
  const pass  = V('reg-password');
  const role  = document.getElementById('reg-role').value;
  if (!name || !email || !pass) return notify('Preencha todos os campos', 'error');
  if (pass.length < 6)          return notify('Senha deve ter mínimo 6 caracteres', 'error');
  try {
    const data = await API.post('/api/register.php', { name, email, password: pass, role });
    currentUser = data.user;
    notify('Conta criada com sucesso! Bem-vindo(a)! 🎉', 'success');
    bootApp();
  } catch(e) {
    notify(e.message, 'error');
  }
}

async function doLogout() {
  await API.get('/api/logout.php').catch(() => {});
  currentUser = null;
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('auth-screen').style.display = '';
  showAuthTab('login');
}

function showAuthTab(tab) {
  document.getElementById('login-form').style.display    = tab === 'login'    ? '' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? '' : 'none';
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
  });
}

function bootApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-shell').classList.remove('hidden');
  renderSidebar();
  navigate(getDefaultPage());
}

function getDefaultPage() {
  if (!currentUser) return 'login';
  if (currentUser.role === 'admin')     return 'admin-dashboard';
  if (currentUser.role === 'professor') return 'prof-dashboard';
  return 'student-home';
}

/* ============================================================
   NAVIGATION
   ============================================================ */
let currentPage   = '';
let pageParams    = {};

function navigate(page, params = {}) {
  currentPage  = page;
  pageParams   = params;
  updateActiveNav(page);
  closeSidebar();
  const mc = document.getElementById('main-content');
  mc.scrollTo ? mc.scrollTo(0, 0) : window.scrollTo(0, 0);
  renderPage();
}

function renderPage() {
  const mc = document.getElementById('main-content');
  mc.innerHTML = '<div style="opacity:0.3;padding:40px;text-align:center;color:var(--text-secondary)">Carregando...</div>';
  getPageHTML().then(html => {
    mc.innerHTML = '';
    const div = document.createElement('div');
    div.className  = 'page-enter';
    div.innerHTML  = html;
    mc.appendChild(div);
    afterRender();
  }).catch(err => {
    mc.innerHTML = `<div class="page-header"><div><h1 class="page-title">Erro</h1><p class="page-subtitle">${err.message}</p></div></div>`;
  });
}

async function getPageHTML() {
  switch (currentPage) {
    case 'admin-dashboard':  return renderAdminDashboard();
    case 'admin-users':      return renderAdminUsers();
    case 'admin-courses':    return renderAdminCourses();
    case 'admin-students':   return renderAdminStudents();
    case 'prof-dashboard':   return renderProfDashboard();
    case 'prof-quizzes':     return renderProfQuizzes();
    case 'prof-builder':     return renderQuizBuilder();
    case 'prof-performance': return renderProfPerformance();
    case 'student-home':     return renderStudentHome();
    case 'student-courses':  return renderStudentCourses();
    case 'course-detail':    return renderCourseDetail();
    case 'quiz-play':        return renderQuizPlay();
    case 'ranking':          return renderRanking();
    case 'achievements':     return renderAchievements();
    case 'profile':          return renderProfile();
    default: return '<div class="page-header"><div><h1 class="page-title">404</h1></div></div>';
  }
}

function afterRender() {
  if (currentPage === 'quiz-play')    initQuizPlay();
  if (currentPage === 'prof-builder') initBuilder();
}

function updateActiveNav(page) {
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
}

/* ============================================================
   SIDEBAR
   ============================================================ */
function renderSidebar() {
  if (!currentUser) return;
  const u         = currentUser;
  const colorClass = 'color-' + (stringHash(u.id) % AVATAR_COLORS);
  const initials  = u.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const lvl       = getLevelInfo(u.xp);
  const nxt       = getNextLevel(u.xp);
  const pct       = getLevelProgress(u.xp);

  let xpSection = '';
  if (u.role === 'aluno') {
    xpSection = `
      <div class="sidebar-xp-bar">
        <div class="sidebar-xp-text">
          <span>${u.xp} XP</span>
          <span>${nxt ? nxt.xp + ' XP' : 'MAX'}</span>
        </div>
        <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${pct}%"></div></div>
      </div>`;
  }

  const roleMap = { admin: 'Administrador', professor: 'Professor', aluno: 'Aluno' };
  document.getElementById('sidebar-user-section').innerHTML = `
    <div class="sidebar-user-flex">
      <div class="sidebar-user-avatar ${colorClass}">${initials}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${u.name}</div>
        <div class="sidebar-user-role">${roleMap[u.role] || u.role}${u.role === 'aluno' ? ' · Nível ' + lvl.level : ''}</div>
      </div>
    </div>${xpSection}`;

  const navs = {
    admin:     [
      { page: 'admin-dashboard', icon: '📊', label: 'Dashboard' },
      { page: 'admin-courses',   icon: '📚', label: 'Cursos' },
      { page: 'admin-users',     icon: '👨‍🏫', label: 'Professores' },
      { page: 'admin-students',  icon: '👨‍🎓', label: 'Alunos' },
    ],
    professor: [
      { page: 'prof-dashboard',   icon: '📊', label: 'Dashboard' },
      { page: 'prof-quizzes',     icon: '📝', label: 'Meus Quizzes' },
      { page: 'prof-builder',     icon: '➕', label: 'Criar Quiz' },
      { page: 'prof-performance', icon: '📈', label: 'Desempenho' },
    ],
    aluno: [
      { page: 'student-home',    icon: '🏠', label: 'Início' },
      { page: 'student-courses', icon: '📚', label: 'Cursos' },
      { page: 'ranking',         icon: '🏆', label: 'Ranking' },
      { page: 'achievements',    icon: '🎯', label: 'Conquistas' },
      { page: 'profile',         icon: '👤', label: 'Perfil' },
    ],
  };

  const items = navs[u.role] || [];
  document.getElementById('sidebar-nav').innerHTML = items.map(it => `
    <div class="nav-item" data-page="${it.page}" onclick="navigate('${it.page}')">
      <span class="nav-icon">${it.icon}</span>
      <span>${it.label}</span>
    </div>`).join('');
  updateActiveNav(currentPage);
}

/* ============================================================
   ADMIN — DASHBOARD
   ============================================================ */
async function renderAdminDashboard() {
  const [users, courses, quizzes, results] = await Promise.all([
    API.get('/api/users.php?role=all'),
    API.get('/api/courses.php'),
    API.get('/api/quizzes.php'),
    API.get('/api/results.php?all=1'),
  ]);
  const profs  = users.filter(u => u.role === 'professor');
  const alunos = users.filter(u => u.role === 'aluno');
  const recentResults = [...results].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Visão geral da plataforma</p>
      </div>
    </div>
    <div class="page-body">
      <div class="stats-grid">
        <div class="stat-card indigo">
          <div class="stat-icon">👥</div>
          <div class="stat-value">${users.length}</div>
          <div class="stat-label">Total de Usuários</div>
          <div class="stat-sub">${profs.length} professores · ${alunos.length} alunos</div>
        </div>
        <div class="stat-card emerald">
          <div class="stat-icon">📚</div>
          <div class="stat-value">${courses.length}</div>
          <div class="stat-label">Cursos Ativos</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-icon">📝</div>
          <div class="stat-value">${quizzes.length}</div>
          <div class="stat-label">Quizzes</div>
          <div class="stat-sub">${quizzes.reduce((a,q)=>a+q.questions.length,0)} questões no total</div>
        </div>
        <div class="stat-card violet">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${results.length}</div>
          <div class="stat-label">Quizzes Realizados</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;flex-wrap:wrap">
        <div class="card">
          <div class="section-header"><span class="section-title">Ação Rápida</span></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <button class="btn btn-primary" onclick="navigate('admin-courses')">📚 Gerenciar Cursos</button>
            <button class="btn btn-ghost"   onclick="navigate('admin-users')">👨‍🏫 Gerenciar Professores</button>
            <button class="btn btn-ghost"   onclick="navigate('admin-students')">👨‍🎓 Ver Alunos</button>
          </div>
        </div>
        <div class="card">
          <div class="section-header"><span class="section-title">Top Alunos</span></div>
          ${alunos.sort((a,b)=>b.xp-a.xp).slice(0,5).map((u,i)=>`
            <div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border)">
              <span style="font-weight:700;width:20px;color:var(--text-muted)">${i+1}</span>
              <span style="flex:1;font-size:.9rem;font-weight:600">${u.name}</span>
              <span class="tag tag-amber">⚡ ${u.xp} XP</span>
            </div>`).join('')}
        </div>
      </div>
      ${recentResults.length ? `
        <div class="card" style="margin-top:20px">
          <div class="section-header"><span class="section-title">Atividade Recente</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Aluno</th><th>Quiz</th><th>Acertos</th><th>XP</th><th>Data</th></tr></thead>
              <tbody>
                ${recentResults.map(r=>`<tr>
                  <td style="font-weight:500">${r.user_name||'—'}</td>
                  <td>${r.quiz_title||'—'}</td>
                  <td><span class="tag tag-emerald">${r.correct}/${r.total}</span></td>
                  <td><span class="tag tag-amber">+${r.xp_earned} XP</span></td>
                  <td style="font-size:.8rem">${fmtDate(r.created_at)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    </div>`;
}

/* ============================================================
   ADMIN — PROFESSORES
   ============================================================ */
async function renderAdminUsers() {
  const [users, quizzes] = await Promise.all([
    API.get('/api/users.php?role=professor'),
    API.get('/api/quizzes.php'),
  ]);
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Professores</h1>
        <p class="page-subtitle">${users.length} professor(es) cadastrado(s)</p>
      </div>
      <button class="btn btn-primary" onclick="openUserModal()">+ Novo Professor</button>
    </div>
    <div class="page-body">
      <div class="card">
        ${users.length === 0
          ? `<div class="empty-state"><div class="empty-state-icon">👨‍🏫</div><h3>Nenhum professor</h3><p>Clique em "Novo Professor" para começar</p></div>`
          : `<div class="data-table-wrap"><table class="data-table">
              <thead><tr><th>Nome</th><th>Email</th><th>Quizzes</th><th>Criado em</th><th>Ações</th></tr></thead>
              <tbody>
                ${users.map(u => {
                  const qs = quizzes.filter(q => q.created_by === u.id).length;
                  return `<tr>
                    <td><div style="display:flex;align-items:center;gap:8px">
                      <div class="sidebar-user-avatar color-${stringHash(u.id)%AVATAR_COLORS}" style="width:32px;height:32px;font-size:.8rem">${u.name[0].toUpperCase()}</div>
                      <span style="font-weight:600;color:var(--text-primary)">${u.name}</span>
                    </div></td>
                    <td>${u.email}</td>
                    <td><span class="tag tag-indigo">${qs}</span></td>
                    <td style="font-size:.8rem">${fmtDate(u.created_at)}</td>
                    <td><div style="display:flex;gap:6px">
                      <button class="btn btn-ghost btn-sm" onclick="openUserModal('${u.id}')">✏️ Editar</button>
                      <button class="btn btn-danger btn-sm" onclick="deleteUser('${u.id}')">🗑️</button>
                    </div></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table></div>`}
      </div>
    </div>`;
}

/* ============================================================
   ADMIN — ALUNOS
   ============================================================ */
async function renderAdminStudents() {
  const users = await API.get('/api/users.php?role=aluno');
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Alunos</h1>
        <p class="page-subtitle">${users.length} aluno(s) cadastrado(s)</p>
      </div>
    </div>
    <div class="page-body">
      <div class="card">
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Aluno</th><th>Email</th><th>XP</th><th>Nível</th><th>Streak</th><th>Quizzes</th></tr></thead>
            <tbody>
              ${users.sort((a,b)=>b.xp-a.xp).map(u => {
                const lvl = getLevelInfo(u.xp);
                return `<tr>
                  <td><div style="display:flex;align-items:center;gap:8px">
                    <div class="sidebar-user-avatar color-${stringHash(u.id)%AVATAR_COLORS}" style="width:32px;height:32px;font-size:.8rem">${u.name[0].toUpperCase()}</div>
                    <span style="font-weight:600;color:var(--text-primary)">${u.name}</span>
                  </div></td>
                  <td style="font-size:.85rem">${u.email}</td>
                  <td><span class="tag tag-amber">⚡ ${u.xp}</span></td>
                  <td><span class="level-badge" style="background:linear-gradient(135deg,${lvl.color},${lvl.color}aa)">Nv${u.level} ${lvl.title}</span></td>
                  <td>${u.streak||0}🔥</td>
                  <td>${u.quizzes_completed||0}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

/* ============================================================
   ADMIN — CURSOS
   ============================================================ */
async function renderAdminCourses() {
  const [courses, quizzes] = await Promise.all([
    API.get('/api/courses.php'),
    API.get('/api/quizzes.php'),
  ]);
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Cursos</h1>
        <p class="page-subtitle">${courses.length} curso(s) disponível(is)</p>
      </div>
      <button class="btn btn-primary" onclick="openCourseModal()">+ Novo Curso</button>
    </div>
    <div class="page-body">
      ${courses.length === 0
        ? `<div class="card"><div class="empty-state"><div class="empty-state-icon">📚</div><h3>Nenhum curso</h3><p>Clique em "Novo Curso" para começar</p></div></div>`
        : `<div class="course-grid">
            ${courses.map(c => {
              const qCount = quizzes.filter(q => q.course_id === c.id).length;
              return `<div class="course-card">
                <div class="course-card-banner" style="background:linear-gradient(135deg,${courseColor(c.id)}22,${courseColor(c.id)}11)">
                  <span style="font-size:3rem">${c.emoji||'📚'}</span>
                </div>
                <div class="course-card-body">
                  <div class="course-card-title">${c.name}</div>
                  <div class="course-card-desc">${c.description||''}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between">
                    <div class="course-card-meta"><span>📝 ${qCount} quiz${qCount!==1?'zes':''}</span></div>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-ghost btn-sm" onclick="openCourseModal('${c.id}')">✏️</button>
                      <button class="btn btn-danger btn-sm" onclick="deleteCourse('${c.id}')">🗑️</button>
                    </div>
                  </div>
                </div>
              </div>`;
            }).join('')}
          </div>`}
    </div>`;
}

/* ============================================================
   PROFESSOR — DASHBOARD
   ============================================================ */
async function renderProfDashboard() {
  const [quizzes, results] = await Promise.all([
    API.get('/api/quizzes.php'),
    API.get('/api/results.php?all=1'),
  ]);
  const courses    = await API.get('/api/courses.php');
  const myQuizzes  = quizzes.filter(q => q.created_by === currentUser.id);
  const myResults  = results.filter(r => myQuizzes.some(q => q.id === r.quiz_id));
  const students   = [...new Set(myResults.map(r => r.user_id))].length;
  const totalQ     = myQuizzes.reduce((a,q) => a + q.questions.length, 0);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Olá, ${currentUser.name.split(' ')[0]}! 👋</h1>
        <p class="page-subtitle">Painel do Professor</p>
      </div>
      <button class="btn btn-primary" onclick="navigate('prof-builder')">+ Criar Quiz</button>
    </div>
    <div class="page-body">
      <div class="stats-grid">
        <div class="stat-card indigo"><div class="stat-icon">📝</div><div class="stat-value">${myQuizzes.length}</div><div class="stat-label">Meus Quizzes</div></div>
        <div class="stat-card emerald"><div class="stat-icon">❓</div><div class="stat-value">${totalQ}</div><div class="stat-label">Total de Questões</div></div>
        <div class="stat-card amber"><div class="stat-icon">👥</div><div class="stat-value">${students}</div><div class="stat-label">Alunos Alcançados</div></div>
        <div class="stat-card violet"><div class="stat-icon">✅</div><div class="stat-value">${myResults.length}</div><div class="stat-label">Quizzes Respondidos</div></div>
      </div>
      <div class="section-header">
        <span class="section-title">Meus Quizzes Recentes</span>
        <button class="btn btn-ghost btn-sm" onclick="navigate('prof-quizzes')">Ver todos</button>
      </div>
      ${myQuizzes.length === 0
        ? `<div class="card"><div class="empty-state"><div class="empty-state-icon">📝</div><h3>Nenhum quiz criado</h3><p>Crie seu primeiro quiz clicando em "+ Criar Quiz"</p></div></div>`
        : `<div class="quiz-list">
            ${myQuizzes.slice(-5).reverse().map(q => {
              const course   = courses.find(c => c.id === q.course_id);
              const qResults = myResults.filter(r => r.quiz_id === q.id);
              const avgScore = qResults.length ? Math.round(qResults.reduce((a,r)=>a+(r.correct/r.total)*100,0)/qResults.length) : null;
              return `<div class="quiz-item" onclick="navigate('prof-builder',{id:'${q.id}'})">
                <div class="quiz-icon" style="background:${courseColor(q.course_id)}22"><span>${course?.emoji||'📝'}</span></div>
                <div class="quiz-info">
                  <div class="quiz-title">${q.title}</div>
                  <div class="quiz-meta">
                    <span>${course?.name||'Sem curso'}</span>
                    <span>${q.questions.length} questões</span>
                    ${avgScore!==null?`<span>Média: ${avgScore}%</span>`:''}
                  </div>
                </div>
                <div class="quiz-actions">
                  <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();navigate('prof-builder',{id:'${q.id}'})">✏️ Editar</button>
                  <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();deleteQuiz('${q.id}')">🗑️</button>
                </div>
              </div>`;
            }).join('')}
          </div>`}
    </div>`;
}

/* ============================================================
   PROFESSOR — QUIZZES
   ============================================================ */
async function renderProfQuizzes() {
  const [quizzes, courses] = await Promise.all([
    API.get('/api/quizzes.php'),
    API.get('/api/courses.php'),
  ]);
  const myQuizzes = quizzes.filter(q => q.created_by === currentUser.id);
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Meus Quizzes</h1>
        <p class="page-subtitle">${myQuizzes.length} quiz(zes) criado(s)</p>
      </div>
      <button class="btn btn-primary" onclick="navigate('prof-builder')">+ Novo Quiz</button>
    </div>
    <div class="page-body">
      ${myQuizzes.length === 0
        ? `<div class="card"><div class="empty-state"><div class="empty-state-icon">📝</div><h3>Nenhum quiz ainda</h3><p>Clique em "+ Novo Quiz" para começar</p></div></div>`
        : `<div class="quiz-list">
            ${myQuizzes.map(q => {
              const course = courses.find(c => c.id === q.course_id);
              return `<div class="quiz-item">
                <div class="quiz-icon" style="background:${courseColor(q.course_id)}22"><span>${course?.emoji||'📝'}</span></div>
                <div class="quiz-info">
                  <div class="quiz-title">${q.title}</div>
                  <div class="quiz-meta"><span>${course?.name||'Sem curso'}</span><span>${q.questions.length} questões</span><span>${fmtDate(q.created_at)}</span></div>
                </div>
                <div class="quiz-actions">
                  <button class="btn btn-ghost btn-sm" onclick="navigate('prof-builder',{id:'${q.id}'})">✏️ Editar</button>
                  <button class="btn btn-danger btn-sm" onclick="deleteQuiz('${q.id}')">🗑️</button>
                </div>
              </div>`;
            }).join('')}
          </div>`}
    </div>`;
}

/* ============================================================
   PROFESSOR — DESEMPENHO
   ============================================================ */
async function renderProfPerformance() {
  const [quizzes, results, courses] = await Promise.all([
    API.get('/api/quizzes.php'),
    API.get('/api/results.php?all=1'),
    API.get('/api/courses.php'),
  ]);
  const myQuizzes = quizzes.filter(q => q.created_by === currentUser.id);
  const allResults= results.filter(r => myQuizzes.some(q => q.id === r.quiz_id));

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Desempenho</h1>
        <p class="page-subtitle">Estatísticas dos seus quizzes</p>
      </div>
    </div>
    <div class="page-body">
      ${myQuizzes.length === 0
        ? `<div class="card"><div class="empty-state"><div class="empty-state-icon">📈</div><h3>Sem dados ainda</h3><p>Crie quizzes para ver o desempenho dos alunos</p></div></div>`
        : `<div class="quiz-list">
            ${myQuizzes.map(q => {
              const course   = courses.find(c => c.id === q.course_id);
              const qResults = allResults.filter(r => r.quiz_id === q.id);
              const avgScore = qResults.length ? Math.round(qResults.reduce((a,r)=>a+(r.correct/r.total)*100,0)/qResults.length) : null;
              const uniq     = new Set(qResults.map(r=>r.user_id)).size;
              return `<div class="quiz-item" style="cursor:default">
                <div class="quiz-icon" style="background:${courseColor(q.course_id)}22"><span>${course?.emoji||'📝'}</span></div>
                <div class="quiz-info">
                  <div class="quiz-title">${q.title}</div>
                  <div class="quiz-meta">
                    <span>${course?.name||'Sem curso'}</span>
                    <span>${uniq} aluno(s)</span>
                    <span>${qResults.length} respostas</span>
                    ${avgScore!==null?`<span class="tag tag-${avgScore>=70?'emerald':'amber'}">${avgScore}% média</span>`:'<span class="tag tag-gray">Sem respostas</span>'}
                  </div>
                </div>
              </div>`;
            }).join('')}
          </div>`}
    </div>`;
}

/* ============================================================
   PROFESSOR — QUIZ BUILDER
   ============================================================ */
let builderState = { title: '', courseId: '', questions: [] };

async function renderQuizBuilder() {
  const courses = await API.get('/api/courses.php');
  const editId  = pageParams.id || null;
  let quiz = null;
  if (editId) {
    quiz = await API.get(`/api/quizzes.php?id=${editId}`);
    builderState = {
      title:     quiz.title,
      courseId:  quiz.course_id || '',
      questions: quiz.questions.map(q => ({
        text: q.text,
        options: [...q.options],
        correct: q.correct,
      })),
    };
  } else if (!pageParams.id) {
    builderState = { title: '', courseId: '', questions: [] };
  }

  return `
    <div class="page-header">
      <div>
        <div class="back-btn" onclick="navigate('prof-quizzes')">← Meus Quizzes</div>
        <h1 class="page-title">${editId ? 'Editar Quiz' : 'Criar Quiz'}</h1>
      </div>
      <button class="btn btn-primary" onclick="saveQuiz('${editId||''}')">💾 Salvar Quiz</button>
    </div>
    <div class="page-body">
      <div class="card" style="margin-bottom:16px">
        <div class="form-group">
          <label>Título do Quiz</label>
          <input type="text" id="builder-title" class="form-control" placeholder="Ex: Operações Básicas" value="${escHtml(builderState.title)}">
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>Curso</label>
          <select id="builder-course" class="form-control">
            <option value="">— Sem curso —</option>
            ${courses.map(c=>`<option value="${c.id}" ${builderState.courseId===c.id?'selected':''}>${c.emoji} ${c.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="builder-questions">
        ${builderState.questions.map((q,i) => renderBuilderQuestion(q,i)).join('')}
      </div>
      <button class="btn btn-ghost" onclick="addBuilderQuestion()" style="width:100%;margin-top:8px;border-style:dashed">
        ➕ Adicionar Questão
      </button>
    </div>`;
}

function renderBuilderQuestion(q, idx) {
  const letters = ['A','B','C','D'];
  return `
    <div class="card" id="bq-${idx}" style="margin-bottom:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <span style="font-weight:700;color:var(--indigo-light)">Questão ${idx+1}</span>
        <button class="btn btn-danger btn-sm" onclick="removeBuilderQuestion(${idx})">🗑️ Remover</button>
      </div>
      <div class="form-group">
        <label>Enunciado</label>
        <textarea class="form-control bq-text" rows="2" data-idx="${idx}" oninput="updateBuilderQ(${idx},'text',this.value)" placeholder="Digite a pergunta...">${escHtml(q.text)}</textarea>
      </div>
      <div class="options-inputs" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${q.options.map((opt,oi)=>`
          <div class="form-group" style="margin-bottom:0">
            <label style="display:flex;align-items:center;gap:6px">
              <input type="radio" name="correct-${idx}" ${q.correct===oi?'checked':''} onchange="updateBuilderQ(${idx},'correct',${oi})">
              Opção ${letters[oi]} ${q.correct===oi?'<span class="tag tag-emerald" style="font-size:.65rem">Correta</span>':''}
            </label>
            <input type="text" class="form-control" value="${escHtml(opt)}" oninput="updateBuilderOpt(${idx},${oi},this.value)" placeholder="Opção ${letters[oi]}">
          </div>`).join('')}
      </div>
    </div>`;
}

function initBuilder() {
  // nothing async needed here — state already set in renderQuizBuilder
}

function addBuilderQuestion() {
  builderState.questions.push({ text: '', options: ['', '', '', ''], correct: 0 });
  refreshBuilder();
}

function removeBuilderQuestion(idx) {
  builderState.questions.splice(idx, 1);
  refreshBuilder();
}

function updateBuilderQ(idx, key, val) {
  builderState.questions[idx][key] = key === 'correct' ? parseInt(val) : val;
  if (key === 'correct') refreshBuilder();
}

function updateBuilderOpt(idx, oi, val) {
  builderState.questions[idx].options[oi] = val;
}

function refreshBuilder() {
  builderState.title    = document.getElementById('builder-title')?.value  || builderState.title;
  builderState.courseId = document.getElementById('builder-course')?.value || builderState.courseId;
  document.getElementById('builder-questions').innerHTML =
    builderState.questions.map((q,i) => renderBuilderQuestion(q,i)).join('');
}

async function saveQuiz(editId) {
  builderState.title    = document.getElementById('builder-title')?.value.trim()  || '';
  builderState.courseId = document.getElementById('builder-course')?.value || '';

  if (!builderState.title)             return notify('Informe o título do quiz', 'error');
  if (!builderState.questions.length)  return notify('Adicione pelo menos 1 questão', 'error');
  for (const [i, q] of builderState.questions.entries()) {
    if (!q.text.trim())                return notify(`Questão ${i+1}: preencha o enunciado`, 'error');
    if (q.options.some(o => !o.trim()))return notify(`Questão ${i+1}: preencha todas as opções`, 'error');
  }

  const payload = {
    title:      builderState.title,
    course_id:  builderState.courseId,
    questions:  builderState.questions,
  };

  try {
    if (editId) {
      await API.put(`/api/quizzes.php?id=${editId}`, payload);
      notify('Quiz atualizado! ✅', 'success');
    } else {
      await API.post('/api/quizzes.php', payload);
      notify('Quiz criado! 🎉', 'success');
    }
    navigate('prof-quizzes');
  } catch(e) {
    notify(e.message, 'error');
  }
}

/* ============================================================
   STUDENT — HOME
   ============================================================ */
async function renderStudentHome() {
  const [progressData] = await Promise.all([
    API.get(`/api/progress.php?user_id=${currentUser.id}`),
  ]);
  const u       = currentUser;
  const lvl     = getLevelInfo(u.xp);
  const nxt     = getNextLevel(u.xp);
  const pct     = getLevelProgress(u.xp);
  const results = progressData.results || [];
  const recentProgress = (progressData.progress||[]).filter(p=>p.done>0).slice(0,3);

  const hour  = new Date().getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const streakDays = Math.min(u.streak||0, 7);
  const streakIcons = Array.from({length:7},(_,i)=>
    `<div class="streak-day ${i<streakDays?'active':'inactive'}">🔥</div>`).join('');

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${greet}, ${u.name.split(' ')[0]}! 👋</h1>
        <p class="page-subtitle">Continue sua jornada de aprendizado</p>
      </div>
    </div>
    <div class="page-body">
      <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-bottom:20px">
        <div class="card">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
            <div class="profile-avatar color-${stringHash(u.id)%AVATAR_COLORS}" style="width:56px;height:56px;font-size:1.4rem">${u.name[0].toUpperCase()}</div>
            <div>
              <div style="font-family:Outfit,sans-serif;font-weight:800;font-size:1.25rem">${u.name}</div>
              <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
                <span class="level-badge" style="background:linear-gradient(135deg,${lvl.color},${lvl.color}aa)">Nível ${u.level} · ${lvl.title}</span>
                <span style="font-size:.8rem;color:var(--amber)">⚡ ${u.xp} XP</span>
              </div>
            </div>
          </div>
          <div style="font-size:.8rem;color:var(--text-secondary);display:flex;justify-content:space-between;margin-bottom:5px">
            <span>${u.xp} XP</span>
            <span>${nxt?nxt.xp+' XP para Nível '+(lvl.level+1):'Nível máximo!'}</span>
          </div>
          <div class="xp-bar-track" style="height:8px">
            <div class="xp-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,${lvl.color},var(--violet))"></div>
          </div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px">
          <div style="font-size:2rem">🔥</div>
          <div style="font-family:Outfit,sans-serif;font-weight:800;font-size:2.5rem;color:var(--amber)">${u.streak||0}</div>
          <div style="font-size:.8rem;color:var(--text-secondary)">dias de streak</div>
        </div>
      </div>
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px">
        <div class="stat-card amber"><div class="stat-icon">⚡</div><div class="stat-value">${u.xp}</div><div class="stat-label">Total de XP</div></div>
        <div class="stat-card indigo"><div class="stat-icon">✅</div><div class="stat-value">${results.length}</div><div class="stat-label">Quizzes Feitos</div></div>
        <div class="stat-card emerald"><div class="stat-icon">🏅</div><div class="stat-value">${(u.badges||[]).length}</div><div class="stat-label">Conquistas</div></div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <span style="font-size:.9rem;color:var(--text-secondary)">Sequência dos últimos 7 dias</span>
        <div class="streak-display">${streakIcons}</div>
      </div>
      ${recentProgress.length > 0 ? `
        <div class="divider"></div>
        <div class="section-header">
          <span class="section-title">Continue de Onde Parou</span>
          <button class="btn btn-ghost btn-sm" onclick="navigate('student-courses')">Ver todos</button>
        </div>
        <div class="course-grid">
          ${recentProgress.map(p=>`
            <div class="course-card" onclick="navigate('course-detail',{id:'${p.course_id}'})">
              <div class="course-card-banner" style="background:linear-gradient(135deg,${courseColor(p.course_id)}22,${courseColor(p.course_id)}11)">
                <span style="font-size:3rem">${p.emoji||'📚'}</span>
              </div>
              <div class="course-card-body">
                <div class="course-card-title">${p.course_name}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:.8rem;color:var(--text-muted)">
                  <span>${p.done}/${p.total_quizzes} quizzes</span>
                  <div style="width:60px;height:5px;background:rgba(255,255,255,.06);border-radius:3px">
                    <div style="width:${p.pct}%;height:100%;background:var(--emerald);border-radius:3px"></div>
                  </div>
                </div>
              </div>
            </div>`).join('')}
        </div>
      ` : `
        <div class="card" style="text-align:center;padding:32px">
          <div style="font-size:3rem;margin-bottom:12px">🚀</div>
          <h3 style="font-family:Outfit,sans-serif;margin-bottom:8px">Pronto para começar?</h3>
          <p style="color:var(--text-secondary);margin-bottom:16px;font-size:.9rem">Explore os cursos disponíveis e complete quizzes para ganhar XP!</p>
          <button class="btn btn-primary" onclick="navigate('student-courses')">Ver Cursos</button>
        </div>`}
    </div>`;
}

/* ============================================================
   STUDENT — CURSOS
   ============================================================ */
async function renderStudentCourses() {
  const [courses, progressData] = await Promise.all([
    API.get('/api/courses.php'),
    API.get(`/api/progress.php?user_id=${currentUser.id}`),
  ]);
  const progress = progressData.progress || [];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Cursos</h1>
        <p class="page-subtitle">${courses.length} curso(s) disponível(is)</p>
      </div>
      <div class="search-bar" id="search-wrap">
        <span class="search-icon">🔍</span>
        <input type="text" placeholder="Buscar cursos..." oninput="filterCourses(this.value)" id="course-search">
      </div>
    </div>
    <div class="page-body">
      ${courses.length===0?`<div class="card"><div class="empty-state"><div class="empty-state-icon">📚</div><h3>Nenhum curso disponível</h3><p>Aguarde o administrador criar cursos</p></div></div>`:''}
      <div class="course-grid" id="courses-grid">
        ${courses.map(c => {
          const p = progress.find(x=>x.course_id===c.id)||{done:0,total_quizzes:0,pct:0};
          return `<div class="course-card" data-name="${c.name.toLowerCase()}" onclick="navigate('course-detail',{id:'${c.id}'})">
            <div class="course-card-banner" style="background:linear-gradient(135deg,${courseColor(c.id)}33,${courseColor(c.id)}11)">
              <span style="font-size:3rem">${c.emoji||'📚'}</span>
            </div>
            <div class="course-card-body">
              <div class="course-card-title">${c.name}</div>
              <div class="course-card-desc">${c.description||''}</div>
              <div style="margin-top:auto">
                <div style="display:flex;justify-content:space-between;font-size:.75rem;color:var(--text-muted);margin-bottom:5px">
                  <span>${p.done}/${p.total_quizzes} concluídos</span>
                  <span>${p.pct}%</span>
                </div>
                <div class="xp-bar-track" style="height:5px"><div class="xp-bar-fill" style="width:${p.pct}%;background:${courseColor(c.id)}"></div></div>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

function filterCourses(val) {
  document.querySelectorAll('#courses-grid .course-card').forEach(c => {
    c.style.display = c.dataset.name.includes(val.toLowerCase()) ? '' : 'none';
  });
}

/* ============================================================
   STUDENT — COURSE DETAIL
   ============================================================ */
async function renderCourseDetail() {
  const [courses, quizzes, progressData] = await Promise.all([
    API.get('/api/courses.php'),
    API.get(`/api/quizzes.php?course_id=${pageParams.id}`),
    API.get(`/api/progress.php?user_id=${currentUser.id}`),
  ]);
  const course  = courses.find(c => c.id === pageParams.id);
  if (!course) return `<div class="page-header"><div><h1 class="page-title">Curso não encontrado</h1></div></div>`;
  const results = progressData.results || [];

  return `
    <div class="page-header">
      <div>
        <div class="back-btn" onclick="navigate('student-courses')">← Cursos</div>
        <h1 class="page-title">${course.emoji} ${course.name}</h1>
        <p class="page-subtitle">${course.description||''}</p>
      </div>
    </div>
    <div class="page-body">
      ${quizzes.length===0?`<div class="card"><div class="empty-state"><div class="empty-state-icon">📝</div><h3>Nenhum quiz ainda</h3><p>Aguarde o professor criar quizzes para este curso</p></div></div>`:''}
      <div class="quiz-list">
        ${quizzes.map(q=>{
          const done = results.find(r=>r.quiz_id===q.id);
          return `<div class="quiz-item" onclick="navigate('quiz-play',{id:'${q.id}'})">
            <div class="quiz-icon" style="background:${courseColor(course.id)}22;font-size:1.4rem">📝</div>
            <div class="quiz-info">
              <div class="quiz-title">${q.title}</div>
              <div class="quiz-meta">
                <span>${q.questions.length} questões</span>
                ${done?`<span class="tag tag-emerald" style="font-size:.7rem">✓ ${done.correct}/${done.total} · +${done.xp_earned} XP</span>`:
                `<span class="tag tag-gray" style="font-size:.7rem">Não respondido</span>`}
              </div>
            </div>
            <button class="btn btn-primary btn-sm">${done?'↺ Refazer':'▶ Começar'}</button>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

/* ============================================================
   QUIZ PLAY ENGINE
   ============================================================ */
let quizState = { quiz: null, current: 0, answers: [], started: false };

async function renderQuizPlay() {
  const quiz   = await API.get(`/api/quizzes.php?id=${pageParams.id}`);
  const course = await API.get('/api/courses.php').then(cs=>cs.find(c=>c.id===quiz.course_id));
  return `
    <div class="page-header">
      <div>
        <div class="back-btn" onclick="navigate('course-detail',{id:'${quiz.course_id}'})">← ${course?.name||'Voltar'}</div>
        <h1 class="page-title">${quiz.title}</h1>
        <p class="page-subtitle">${quiz.questions.length} questões · ${quiz.questions.length*XP.CORRECT} XP possíveis</p>
      </div>
    </div>
    <div class="page-body">
      <div id="quiz-play-container"></div>
    </div>`;
}

function initQuizPlay() {
  API.get(`/api/quizzes.php?id=${pageParams.id}`).then(quiz => {
    quizState = { quiz, current: 0, answers: [], started: true };
    renderQuizQuestion();
  });
}

function renderQuizQuestion() {
  const { quiz, current } = quizState;
  const q       = quiz.questions[current];
  const total   = quiz.questions.length;
  const pct     = Math.round((current / total) * 100);
  const letters = ['A','B','C','D'];
  const container = document.getElementById('quiz-play-container');
  if (!container) return;
  container.innerHTML = `
    <div class="quiz-play-header">
      <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>
      <div class="quiz-progress-text">
        <span>Questão ${current+1} de ${total}</span>
        <span>⚡ ${current*XP.CORRECT} XP acumulados</span>
      </div>
    </div>
    <div class="question-card">
      <div class="question-number">Questão ${current+1}</div>
      <div class="question-text">${q.text}</div>
      <div class="options-grid">
        ${q.options.map((opt,oi)=>`
          <button class="option-btn" onclick="selectOption(${oi})" id="opt-${oi}">
            <div class="option-label">${letters[oi]}</div>
            <span>${opt}</span>
          </button>`).join('')}
      </div>
      <div id="quiz-feedback" style="display:none"></div>
    </div>`;
}

function selectOption(idx) {
  const { quiz, current } = quizState;
  const q       = quiz.questions[current];
  const correct = q.correct === idx;

  document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);
  document.getElementById('opt-' + idx).classList.add(correct ? 'correct' : 'wrong');
  if (!correct) document.getElementById('opt-' + q.correct).classList.add('correct');

  quizState.answers.push({ idx, correct });

  const fb = document.getElementById('quiz-feedback');
  fb.style.display = 'flex';
  fb.className     = 'quiz-feedback ' + (correct ? 'correct' : 'wrong');
  fb.innerHTML = correct
    ? `<span class="feedback-icon">✅</span><div class="feedback-text">Correto! <span>+${XP.CORRECT} XP</span></div>`
    : `<span class="feedback-icon">❌</span><div class="feedback-text">Incorreto! A resposta era: <span>${q.options[q.correct]}</span></div>`;

  setTimeout(() => {
    quizState.current++;
    if (quizState.current < quiz.questions.length) {
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  }, 1800);
}

async function finishQuiz() {
  const { quiz, answers } = quizState;
  const correct  = answers.filter(a => a.correct).length;
  const total    = quiz.questions.length;
  const perfect  = correct === total;
  const xpEarned = correct * XP.CORRECT + XP.COMPLETE + (perfect ? XP.PERFECT : 0);
  const pct      = Math.round((correct / total) * 100);

  try {
    const data = await API.post('/api/results.php', {
      quiz_id: quiz.id,
      correct,
      total,
      perfect,
    });

    // Sync currentUser
    currentUser = data.user;
    renderSidebar();

    const newBadges = data.new_badges || [];
    if (data.level_up) {
      setTimeout(() => notify(`🎉 Subiu para Nível ${data.new_level}!`, 'success'), 600);
    }
    newBadges.forEach(bid => {
      const b = BADGES.find(x => x.id === bid);
      if (b) setTimeout(() => notify(`🏅 Conquista: ${b.icon} ${b.name}`, 'warning'), 1200);
    });
    showXPFloat(`+${data.xp_earned} XP`);

    const trophy = pct>=80?'🏆':pct>=60?'🥈':'🎖️';
    const container = document.getElementById('quiz-play-container');
    if (!container) return;
    container.innerHTML = `
      <div class="results-screen">
        <div class="results-trophy">${trophy}</div>
        <h1 class="results-title">${pct>=80?'Excelente!':pct>=60?'Bom trabalho!':'Continue tentando!'}</h1>
        <p class="results-subtitle">${pct>=80?'Você arrasou neste quiz!':pct>=60?'Resultado muito bom!':'Pratique mais para melhorar!'}</p>
        <div class="results-xp-badge">⚡ +${data.xp_earned} XP ganhos!</div>
        <div class="results-stats-row">
          <div class="result-stat"><div class="val" style="color:var(--emerald)">${correct}</div><div class="lbl">Acertos</div></div>
          <div class="result-stat"><div class="val" style="color:var(--rose)">${total-correct}</div><div class="lbl">Erros</div></div>
          <div class="result-stat"><div class="val" style="color:var(--indigo-light)">${pct}%</div><div class="lbl">Aproveit.</div></div>
        </div>
        ${newBadges.length?`
          <div class="badges-unlocked">
            <div style="font-size:.85rem;color:var(--text-secondary);margin-bottom:8px;font-weight:600">🎉 Conquistas Desbloqueadas!</div>
            ${newBadges.map(bid=>{ const b=BADGES.find(x=>x.id===bid); return b?`<span class="badge-unlock-item">${b.icon} ${b.name}</span>`:''; }).join('')}
          </div>`:''}
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-ghost" onclick="initQuizPlay()">↺ Tentar Novamente</button>
          <button class="btn btn-primary" onclick="navigate('course-detail',{id:'${quiz.course_id}'})">← Voltar ao Curso</button>
        </div>
      </div>`;
  } catch(e) {
    notify('Erro ao salvar resultado: ' + e.message, 'error');
  }
}

/* ============================================================
   RANKING
   ============================================================ */
async function renderRanking() {
  const data   = await API.get('/api/badges.php?type=ranking');
  const alunos = data.ranking || [];
  const medals = ['🥇','🥈','🥉'];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Ranking Global</h1>
        <p class="page-subtitle">Top alunos da plataforma</p>
      </div>
    </div>
    <div class="page-body" style="max-width:640px">
      ${alunos.length===0?`<div class="card"><div class="empty-state"><div class="empty-state-icon">🏆</div><h3>Nenhum aluno ainda</h3></div></div>`:''}
      ${alunos.map((u,i)=>{
        const lvl      = getLevelInfo(u.xp);
        const colorClass='color-'+(stringHash(u.id)%AVATAR_COLORS);
        const isMe     = u.id===currentUser.id;
        return `<div class="ranking-item ${isMe?'me':''}">
          <div class="rank-pos ${i<3?'rank-'+(i+1):''}">${i<3?medals[i]:`#${i+1}`}</div>
          <div class="rank-avatar ${colorClass}">${u.name[0].toUpperCase()}</div>
          <div class="rank-info">
            <div class="rank-name">${u.name}${isMe?' (você)':''}</div>
            <div class="rank-level">Nível ${u.level} · ${lvl.title} · ${u.streak||0}🔥</div>
          </div>
          <div class="rank-xp">⚡ ${u.xp}</div>
        </div>`;
      }).join('')}
    </div>`;
}

/* ============================================================
   ACHIEVEMENTS
   ============================================================ */
async function renderAchievements() {
  const data   = await API.get(`/api/badges.php?user_id=${currentUser.id}`);
  const earned = data.earned || [];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Conquistas</h1>
        <p class="page-subtitle">${earned.length} de ${BADGES.length} desbloqueadas</p>
      </div>
    </div>
    <div class="page-body">
      <div class="card mb-24" style="display:flex;align-items:center;gap:14px">
        <div style="font-size:2.5rem">🏅</div>
        <div style="flex:1">
          <div style="font-weight:600;margin-bottom:4px">Progresso de Conquistas</div>
          <div class="xp-bar-track" style="height:8px"><div class="xp-bar-fill" style="width:${Math.round((earned.length/BADGES.length)*100)}%"></div></div>
          <div style="font-size:.8rem;color:var(--text-muted);margin-top:4px">${earned.length}/${BADGES.length} conquistadas</div>
        </div>
      </div>
      <div class="achievements-grid">
        ${BADGES.map(b=>`
          <div class="achievement-card ${earned.includes(b.id)?'unlocked':'locked'}">
            <div class="achievement-icon">${b.icon}</div>
            <div class="achievement-name">${b.name}</div>
            <div class="achievement-desc">${b.desc}</div>
            <div class="achievement-xp">${earned.includes(b.id)?'✅ Conquistada':'🔒 +'+b.xp+' XP'}</div>
          </div>`).join('')}
      </div>
    </div>`;
}

/* ============================================================
   PROFILE
   ============================================================ */
async function renderProfile() {
  const [progressData] = await Promise.all([
    API.get(`/api/progress.php?user_id=${currentUser.id}`),
  ]);
  const u          = currentUser;
  const results    = progressData.results || [];
  const lvl        = getLevelInfo(u.xp);
  const totalCorr  = results.reduce((a,r)=>a+r.correct,0);
  const totalQ     = results.reduce((a,r)=>a+r.total,0);
  const accuracy   = totalQ>0?Math.round((totalCorr/totalQ)*100):0;

  return `
    <div class="page-header">
      <div><h1 class="page-title">Meu Perfil</h1></div>
      <button class="btn btn-ghost btn-sm" onclick="openEditProfile()">✏️ Editar</button>
    </div>
    <div class="page-body">
      <div class="profile-header">
        <div class="profile-avatar color-${stringHash(u.id)%AVATAR_COLORS}">${u.name[0].toUpperCase()}</div>
        <div class="profile-info">
          <h2>${u.name}</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
            <span class="level-badge" style="background:linear-gradient(135deg,${lvl.color},${lvl.color}aa)">Nível ${u.level} · ${lvl.title}</span>
            <span class="tag tag-amber">⚡ ${u.xp} XP</span>
            <span class="tag tag-rose">🔥 ${u.streak||0} dias</span>
          </div>
          <div style="font-size:.85rem;color:var(--text-muted);margin-top:8px">${u.email}</div>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-card emerald"><div class="stat-icon">✅</div><div class="stat-value">${results.length}</div><div class="stat-label">Quizzes Feitos</div></div>
        <div class="stat-card indigo"><div class="stat-icon">🎯</div><div class="stat-value">${accuracy}%</div><div class="stat-label">Taxa de Acertos</div></div>
        <div class="stat-card amber"><div class="stat-icon">🏅</div><div class="stat-value">${(u.badges||[]).length}</div><div class="stat-label">Conquistas</div></div>
        <div class="stat-card violet"><div class="stat-icon">🔥</div><div class="stat-value">${u.streak||0}</div><div class="stat-label">Streak Atual</div></div>
      </div>
      <div class="section-header" style="margin-top:4px"><span class="section-title">Conquistas Obtidas</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${(u.badges||[]).length===0?`<p style="color:var(--text-muted);font-size:.875rem">Nenhuma conquista ainda. Complete quizzes para desbloquear!</p>`:''}
        ${(u.badges||[]).map(bid=>{
          const b=BADGES.find(x=>x.id===bid);
          return b?`<div style="display:inline-flex;align-items:center;gap:6px;padding:8px 12px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.2);border-radius:var(--r-full);font-size:.85rem;font-weight:600">
            ${b.icon} ${b.name}
          </div>`:'';
        }).join('')}
      </div>
    </div>`;
}

function openEditProfile() {
  const u = currentUser;
  openModal('Editar Perfil', `
    <div class="form-group"><label>Nome</label><input type="text" id="edit-name" class="form-control" value="${escHtml(u.name)}"></div>
    <div class="form-group"><label>Email</label><input type="email" id="edit-email" class="form-control" value="${escHtml(u.email)}"></div>
    <div class="form-group" style="margin-bottom:0"><label>Nova Senha (deixe vazio para manter)</label><input type="password" id="edit-pass" class="form-control" placeholder="Nova senha"></div>
  `, [
    { label: 'Cancelar', cls: 'btn-ghost',   cb: closeModal },
    { label: 'Salvar',   cls: 'btn-primary', cb: saveProfile },
  ]);
}

async function saveProfile() {
  const name  = V('edit-name').trim();
  const email = V('edit-email').trim().toLowerCase();
  const pass  = V('edit-pass');
  if (!name || !email) return notify('Preencha nome e email', 'error');
  try {
    await API.put('/api/profile.php', { name, email, password: pass });
    currentUser.name  = name;
    currentUser.email = email;
    closeModal();
    renderSidebar();
    navigate('profile');
    notify('Perfil atualizado!', 'success');
  } catch(e) {
    notify(e.message, 'error');
  }
}

/* ============================================================
   ADMIN/PROF MODALS — USERS
   ============================================================ */
async function openUserModal(id) {
  let u = null;
  if (id) {
    const users = await API.get('/api/users.php?role=professor');
    u = users.find(x => x.id === id);
  }
  openModal(u ? 'Editar Professor' : 'Novo Professor', `
    <div class="form-group"><label>Nome Completo</label><input type="text" id="um-name" class="form-control" placeholder="Nome do professor" value="${u?.name||''}"></div>
    <div class="form-group"><label>Email</label><input type="email" id="um-email" class="form-control" placeholder="email@escola.com" value="${u?.email||''}"></div>
    <div class="form-group" style="margin-bottom:0"><label>Senha ${u?'(deixe vazio para manter)':''}</label><input type="password" id="um-pass" class="form-control" placeholder="${u?'Nova senha':'Senha'}"></div>
  `, [
    { label: 'Cancelar', cls: 'btn-ghost',   cb: closeModal },
    { label: 'Salvar',   cls: 'btn-primary', cb: () => saveUserModal(id) },
  ]);
}

async function saveUserModal(editId) {
  const name  = V('um-name').trim();
  const email = V('um-email').trim().toLowerCase();
  const pass  = V('um-pass');
  if (!name || !email) return notify('Preencha todos os campos', 'error');
  try {
    if (editId) {
      await API.put(`/api/users.php?id=${editId}`, { name, email, password: pass });
    } else {
      if (!pass || pass.length < 6) return notify('Senha deve ter mínimo 6 caracteres', 'error');
      await API.post('/api/users.php', { name, email, password: pass });
    }
    closeModal();
    navigate('admin-users');
    notify(editId ? 'Professor atualizado!' : 'Professor criado!', 'success');
  } catch(e) {
    notify(e.message, 'error');
  }
}

async function deleteUser(id) {
  if (!confirmAction('Tem certeza que deseja excluir este professor?')) return;
  try {
    await API.del(`/api/users.php?id=${id}`);
    navigate('admin-users');
    notify('Professor excluído', 'info');
  } catch(e) {
    notify(e.message, 'error');
  }
}

/* ============================================================
   ADMIN — CURSOS MODALS
   ============================================================ */
async function openCourseModal(id) {
  let c = null;
  if (id) {
    const courses = await API.get('/api/courses.php');
    c = courses.find(x => x.id === id);
  }
  const emojis = COURSE_EMOJIS;
  openModal(c ? 'Editar Curso' : 'Novo Curso', `
    <div class="form-group"><label>Nome do Curso</label><input type="text" id="cm-name" class="form-control" placeholder="Ex: Matemática Básica" value="${c?.name||''}"></div>
    <div class="form-group"><label>Descrição</label><textarea id="cm-desc" class="form-control" rows="3" placeholder="Descreva o conteúdo do curso">${c?.description||''}</textarea></div>
    <div class="form-group" style="margin-bottom:0">
      <label>Emoji / Ícone</label>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
        ${emojis.map(e=>`<button type="button" class="btn btn-ghost btn-sm emoji-pick ${(c?.emoji||emojis[0])===e?'active-emoji':''}" style="font-size:1.3rem;padding:4px 8px" onclick="pickEmoji(this,'${e}')">${e}</button>`).join('')}
      </div>
      <input type="hidden" id="cm-emoji" value="${c?.emoji||emojis[0]}">
    </div>
  `, [
    { label: 'Cancelar', cls: 'btn-ghost',   cb: closeModal },
    { label: 'Salvar',   cls: 'btn-primary', cb: () => saveCourseModal(id) },
  ]);
}

function pickEmoji(el, emoji) {
  document.querySelectorAll('.emoji-pick').forEach(b => b.classList.remove('active-emoji'));
  el.classList.add('active-emoji');
  el.style.background = 'rgba(99,102,241,.2)';
  document.getElementById('cm-emoji').value = emoji;
}

async function saveCourseModal(editId) {
  const name  = V('cm-name').trim();
  const desc  = document.getElementById('cm-desc').value.trim();
  const emoji = document.getElementById('cm-emoji').value;
  if (!name) return notify('Informe o nome do curso', 'error');
  try {
    if (editId) {
      await API.put(`/api/courses.php?id=${editId}`, { name, description: desc, emoji });
    } else {
      await API.post('/api/courses.php', { name, description: desc, emoji });
    }
    closeModal();
    navigate('admin-courses');
    notify(editId ? 'Curso atualizado!' : 'Curso criado!', 'success');
  } catch(e) {
    notify(e.message, 'error');
  }
}

async function deleteCourse(id) {
  if (!confirmAction('Excluir este curso? Os quizzes associados também serão removidos.')) return;
  try {
    await API.del(`/api/courses.php?id=${id}`);
    navigate('admin-courses');
    notify('Curso excluído', 'info');
  } catch(e) {
    notify(e.message, 'error');
  }
}

async function deleteQuiz(id) {
  if (!confirmAction('Excluir este quiz?')) return;
  try {
    await API.del(`/api/quizzes.php?id=${id}`);
    notify('Quiz excluído', 'info');
    navigate(currentPage === 'prof-quizzes' ? 'prof-quizzes' : 'prof-dashboard');
  } catch(e) {
    notify(e.message, 'error');
  }
}

/* ============================================================
   UI UTILITIES (iguais ao original)
   ============================================================ */
function openModal(title, body, actions = []) {
  const overlay = document.getElementById('modal-overlay');
  const box     = document.getElementById('modal-box');
  box.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">${title}</h3>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">${body}</div>
    <div class="modal-footer">
      ${actions.map((a,i)=>`<button class="btn ${a.cls||'btn-ghost'}" id="modal-action-${i}">${a.label}</button>`).join('')}
    </div>`;
  actions.forEach((a, i) => {
    document.getElementById('modal-action-' + i).addEventListener('click', a.cb);
  });
  overlay.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

function confirmAction(msg) { return window.confirm(msg); }

let notifId = 0;
function notify(msg, type = 'info') {
  const icons     = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  const container = document.getElementById('notifications');
  const el        = document.createElement('div');
  el.className    = `notif notif-${type}`;
  el.innerHTML    = `<span>${icons[type]||''}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('fade-out');
    setTimeout(() => el.remove(), 350);
  }, 3500);
}

function showXPFloat(txt) {
  const el      = document.createElement('div');
  el.className  = 'xp-float';
  el.textContent= txt;
  el.style.left = (window.innerWidth / 2 - 30) + 'px';
  el.style.top  = '80px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('show');
}

/* ============================================================
   HELPERS
   ============================================================ */
function V(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function fmtDate(ts) {
  if (!ts) return '—';
  // Normaliza formato MySQL '2024-01-01 12:00:00' → ISO 8601 para compatibilidade cross-browser
  const d = new Date(String(ts).replace(' ', 'T'));
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit' });
}

function stringHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function courseColor(id) {
  const colors = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#f97316'];
  return colors[stringHash(id || 'x') % colors.length];
}

function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ============================================================
   INIT
   ============================================================ */
(async function init() {
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.getElementById('modal-overlay')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // Tenta retomar sessão existente
  try {
    const data = await API.get('/api/me.php');
    if (data.authenticated) {
      currentUser = data.user;
      hideLoader();
      bootApp();
      return;
    }
  } catch {}

  // Sem sessão — mostra tela de login
  hideLoader();
  document.getElementById('auth-screen').style.display = '';
})();

function hideLoader() {
  const el = document.getElementById('app-loading');
  if (el) el.remove();
}
