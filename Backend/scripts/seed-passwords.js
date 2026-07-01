/**
 * Los usuarios de ejemplo en init.sql tienen hashes falsos ('$2a$10$hashadmin', etc.)
 * que no son contraseñas bcrypt reales, así que no podrás iniciar sesión con ellos
 * hasta correr este script una vez (con los contenedores ya levantados).
 *
 * Uso:
 *   docker compose exec backend node Backend/scripts/seed-passwords.js
 *
 * Esto fija la contraseña "Colegio2026!" para TODOS los usuarios de prueba.
 * Cámbiala después o crea tus propias cuentas vía POST /api/auth/register.
 */
const bcrypt = require('bcryptjs');
const pool   = require('../db');

const PASSWORD_DEMO = 'Colegio2026!';

async function main() {
  const hash = await bcrypt.hash(PASSWORD_DEMO, 10);
  const result = await pool.query('UPDATE users SET password = $1 RETURNING correo', [hash]);
  console.log(`Contraseña actualizada para ${result.rows.length} usuarios. Contraseña demo: ${PASSWORD_DEMO}`);
  await pool.end();
}

main().catch(err => {
  console.error('Error al actualizar contraseñas:', err.message);
  process.exit(1);
});
