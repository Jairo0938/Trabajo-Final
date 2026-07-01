const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const pool     = require('../db');
const { verifyToken } = require('../Middleware/auth');

const JWT_SECRET   = process.env.JWT_SECRET;
const JWT_EXPIRES  = process.env.JWT_EXPIRES_IN || '2h';
const SALT_ROUNDS   = 10;

const ROLES_VALIDOS = ['administrador', 'profesor', 'estudiante', 'apoderado'];

/* ─────────────────────────────────────────
   POST /api/auth/register
───────────────────────────────────────── */
router.post('/register', async (req, res) => {
  try {
    const { nombre, apellido, correo, password, rol } = req.body;

    if (!nombre || !apellido || !correo || !password || !rol) {
      return res.status(400).json({ error: 'nombre, apellido, correo, password y rol son obligatorios' });
    }

    if (!ROLES_VALIDOS.includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
    }

    const correoNormalizado = correo.trim().toLowerCase();

    const existe = await pool.query('SELECT id FROM users WHERE correo = $1', [correoNormalizado]);
    if (existe.rows.length) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (nombre, apellido, correo, password, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre, apellido, correo, rol, fecha_creacion`,
      [nombre.trim(), apellido.trim(), correoNormalizado, hash, rol]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      { id: user.id, correo: user.correo, rol: user.rol },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    res.status(201).json({ mensaje: 'Cuenta creada correctamente', token, user });
  } catch (err) {
    console.error('POST /api/auth/register', err.message);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

/* ─────────────────────────────────────────
   POST /api/auth/login
───────────────────────────────────────── */
router.post('/login', async (req, res) => {
  try {
    const { correo, password } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ error: 'correo y password son obligatorios' });
    }

    const correoNormalizado = correo.trim().toLowerCase();

    const result = await pool.query('SELECT * FROM users WHERE correo = $1', [correoNormalizado]);
    if (!result.rows.length) {
      // mensaje genérico: no revelar si el correo existe o no
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }

    const user = result.rows[0];
    const passwordOk = await bcrypt.compare(password, user.password);

    if (!passwordOk) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }

    const token = jwt.sign(
      { id: user.id, correo: user.correo, rol: user.rol },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    res.json({
      mensaje: 'Acceso correcto',
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        correo: user.correo,
        rol: user.rol
      }
    });
  } catch (err) {
    console.error('POST /api/auth/login', err.message);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

/* ─────────────────────────────────────────
   GET /api/auth/me  – datos del usuario autenticado
   (requiere header Authorization: Bearer <token>)
───────────────────────────────────────── */
router.get('/me', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nombre, apellido, correo, rol, fecha_creacion FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('GET /api/auth/me', err.message);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
});

module.exports = router;