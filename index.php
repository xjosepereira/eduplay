<?php
// index.php — Ponto de entrada da aplicação EduPlay
require_once __DIR__ . '/config/helpers.php';
startSession();
?><!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>EduPlay — Plataforma de Aprendizagem Gamificada</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<div id="app">

  <!-- Auth Screen -->
  <div id="auth-screen" style="display:none">
    <div class="auth-box">
      <div class="auth-logo">
        <div class="logo-icon">🎮</div>
        <h1>Edu<span>Play</span></h1>
        <p>Plataforma de Aprendizagem Gamificada</p>
      </div>
      <div class="auth-tabs">
        <button class="auth-tab active" onclick="showAuthTab('login')">Entrar</button>
        <button class="auth-tab" onclick="showAuthTab('register')">Criar Conta</button>
      </div>

      <!-- Login Form -->
      <div id="login-form">
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="login-email" class="form-control" placeholder="seu@email.com">
        </div>
        <div class="form-group">
          <label>Senha</label>
          <input type="password" id="login-password" class="form-control" placeholder="••••••••"
                 onkeydown="if(event.key==='Enter') doLogin()">
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:8px" onclick="doLogin()">Entrar na Plataforma</button>
        <div class="auth-hint">
          <strong>Contas de demonstração:</strong>
          <div class="demo-creds">
            <div class="demo-cred-item">
              <span class="cred-role admin">Admin</span>
              <span class="cred-info">admin@edu.com / admin123</span>
            </div>
            <div class="demo-cred-item">
              <span class="cred-role professor">Professor</span>
              <span class="cred-info">prof@edu.com / 123456</span>
            </div>
            <div class="demo-cred-item">
              <span class="cred-role aluno">Aluno</span>
              <span class="cred-info">aluno@edu.com / 123456</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Register Form -->
      <div id="register-form" style="display:none">
        <div class="form-group">
          <label>Nome Completo</label>
          <input type="text" id="reg-name" class="form-control" placeholder="Seu nome">
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="reg-email" class="form-control" placeholder="seu@email.com">
        </div>
        <div class="form-group">
          <label>Senha</label>
          <input type="password" id="reg-password" class="form-control" placeholder="Mínimo 6 caracteres">
        </div>
        <div class="form-group">
          <label>Tipo de Conta</label>
          <select id="reg-role" class="form-control">
            <option value="aluno">Aluno</option>
            <option value="professor">Professor</option>
          </select>
        </div>
        <button class="btn btn-success btn-block" style="margin-top:8px" onclick="doRegister()">Criar Conta</button>
      </div>
    </div>
  </div>

  <!-- App Shell -->
  <div id="app-shell" class="hidden">
    <button id="hamburger" onclick="toggleSidebar()">☰</button>
    <div id="sidebar-overlay" onclick="closeSidebar()"></div>

    <!-- Sidebar -->
    <nav id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">🎮</div>
        <div class="sidebar-logo-text">Edu<span>Play</span></div>
      </div>
      <div id="sidebar-user-section" class="sidebar-user"></div>
      <div class="sidebar-nav" id="sidebar-nav"></div>
      <div class="sidebar-footer">
        <div class="nav-item" onclick="doLogout()">
          <span class="nav-icon">🚪</span>
          <span>Sair</span>
        </div>
      </div>
    </nav>

    <!-- Main Content -->
    <main id="main-content"></main>
  </div>

  <!-- Modal -->
  <div id="modal-overlay" class="hidden">
    <div class="modal-box" id="modal-box"></div>
  </div>

  <!-- Notifications -->
  <div id="notifications"></div>
</div>

<!-- Loading overlay shown while checking session -->
<div id="app-loading" style="
  position:fixed;inset:0;z-index:99999;background:#07070f;
  display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px;
">
  <div style="font-size:2.5rem">🎮</div>
  <div style="font-family:'Outfit',sans-serif;font-weight:800;font-size:1.4rem;color:#818cf8">EduPlay</div>
  <div style="width:40px;height:3px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;margin-top:4px">
    <div style="height:100%;background:linear-gradient(90deg,#6366f1,#8b5cf6);border-radius:2px;animation:loadBar 1s ease infinite alternate"></div>
  </div>
  <style>@keyframes loadBar{from{width:20%}to{width:100%}}</style>
</div>
<script src="assets/js/app.js"></script>
</body>
</html>
