# EduPlay — Plataforma de Aprendizagem Gamificada
### PHP + MariaDB

---

## 📦 Requisitos

- PHP 8.0+
- MariaDB 10.x / MySQL 8.x
- Apache com mod_rewrite (XAMPP / Laragon / qualquer LAMP)

---

## 🚀 Instalação

### 1. Copie o projeto

Coloque a pasta `eduplay/` dentro do seu webroot:
- **XAMPP:** `C:/xampp/htdocs/eduplay/`

### 2. Importe o banco de dados

```bash
# Via terminal MySQL:
mysql -u root -p < database.sql

# Ou via phpMyAdmin:
# Importar o arquivo database.sql
```

### 3. Configure o banco (se necessário)

Edite `config/database.php`:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'eduplay');
define('DB_USER', 'root');
define('DB_PASS', '');  // sua senha
```

### 4. Acesse

```
http://localhost/eduplay/
```

---

## 🔑 Contas de Demonstração

| Perfil     | Email             | Senha    |
|------------|-------------------|----------|
| Admin      | admin@edu.com     | admin123 |
| Professor  | prof@edu.com      | 123456   |
| Professor  | carlos@edu.com    | 123456   |
| Aluno      | aluno@edu.com     | 123456   |
| Aluno      | maria@edu.com     | 123456   |
| Aluno      | pedro@edu.com     | 123456   |
| Aluno      | ana@edu.com       | 123456   |

---

## 📁 Estrutura

```
/eduplay
 ├── /api
 │    ├── login.php         — POST: autenticação
 │    ├── logout.php        — GET: encerra sessão
 │    ├── register.php      — POST: cadastro
 │    ├── me.php            — GET: sessão atual
 │    ├── users.php         — CRUD usuários
 │    ├── courses.php       — CRUD cursos
 │    ├── quizzes.php       — CRUD quizzes + questões
 │    ├── results.php       — POST resultado + XP + badges
 │    ├── progress.php      — GET progresso por curso
 │    ├── badges.php        — GET badges / ranking
 │    └── profile.php       — PUT editar perfil
 ├── /config
 │    ├── database.php      — Conexão PDO
 │    └── helpers.php       — Funções compartilhadas + gamificação
 ├── /assets
 │    └── /js
 │         └── app.js       — SPA frontend (async/await)
 ├── index.php              — Ponto de entrada + HTML/CSS
 ├── .htaccess              — Roteamento + segurança
 └── database.sql           — Schema + seed data
```

---

## 🎮 Funcionalidades

- ✅ 3 perfis: Admin, Professor, Aluno
- ✅ Sistema de XP e níveis (10 níveis)
- ✅ 10 badges / conquistas
- ✅ Streak diário
- ✅ Ranking global
- ✅ Quiz engine com feedback em tempo real
- ✅ Quiz builder para professores
- ✅ Sessão via PHP Session (sem localStorage)
- ✅ Senhas com bcrypt (password_hash)
- ✅ PDO + prepared statements
- ✅ API REST-like JSON
- ✅ SPA mantida (sem reload de página)
- ✅ Dark mode, layout responsivo

---

## 🔒 Segurança

- `password_hash()` + `password_verify()` em todas as senhas
- PDO com prepared statements (sem SQL injection)
- Validação de inputs em todos os endpoints
- Proteção de rotas por role
- Headers de segurança via `.htaccess`
- Bloqueio de acesso direto a `/config/`
