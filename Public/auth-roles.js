/**
 * auth-roles.js  –  Utilidad compartida de autenticación y roles
 * Incluir en cada página protegida:  <script src="/auth-roles.js"></script>
 */

const AUTH_TOKEN_KEY = 'token';
const AUTH_USER_KEY  = 'user';

/** Devuelve el objeto usuario guardado en localStorage, o null. */
function getUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_USER_KEY)); }
  catch { return null; }
}

/** Devuelve el token JWT, o null. */
function getToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || null;
}

/** Devuelve el rol del usuario actual, o null si no está autenticado. */
function getRole() {
  const u = getUser();
  return u ? u.rol : null;
}

/**
 * Redirige a auth.html si no hay sesión activa.
 * Retorna true si el usuario está autenticado.
 */
function requireAuth(redirect = '/auth.html') {
  if (!getToken() || !getUser()) {
    window.location.href = redirect;
    return false;
  }
  return true;
}

/**
 * Redirige si el usuario no tiene alguno de los roles indicados.
 * @param {string[]} allowedRoles - Ej. ['administrador', 'profesor']
 */
function requireRole(allowedRoles, redirect = '/index.html') {
  if (!requireAuth()) return false;
  if (!allowedRoles.includes(getRole())) {
    window.location.href = redirect;
    return false;
  }
  return true;
}

/**
 * Oculta los elementos que tengan data-roles si el rol actual no está incluido.
 * Uso en HTML:  <button data-roles="administrador,profesor">Eliminar</button>
 */
function applyRoleUI() {
  const rol = getRole();
  document.querySelectorAll('[data-roles]').forEach(el => {
    const allowed = el.dataset.roles.split(',').map(r => r.trim());
    if (!allowed.includes(rol)) {
      el.style.display = 'none';
    }
  });
}

/**
 * Actualiza el área de autenticación del header con el nombre del usuario
 * y un botón de cerrar sesión si está logueado.
 * Busca el elemento con id="header-auth".
 */
function updateHeaderAuth() {
  const container = document.getElementById('header-auth');
  if (!container) return;
  const user = getUser();
  if (user) {
    const rolLabels = {
      administrador: '🛡️ Admin',
      profesor:      '👨‍🏫 Profesor',
      estudiante:    '🎓 Alumno',
      apoderado:     '👨‍👧 Apoderado'
    };
    container.innerHTML = `
      <span style="font-size:.85rem;color:var(--navy);font-weight:600;">
        ${rolLabels[user.rol] || user.rol} · ${user.nombre}
      </span>
      <button class="btn btn-outline" onclick="logout()" style="padding:.3rem .9rem;font-size:.8rem;">
        Cerrar sesión
      </button>
    `;
  } else {
    container.innerHTML = `
      <a href="/auth.html" class="btn btn-outline">Iniciar sesión</a>
      <a href="/auth.html" class="btn btn-primary">Registrarse</a>
    `;
  }
}

/** Cierra la sesión y redirige al inicio. */
function logout() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  window.location.href = '/auth.html';
}
