const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { verifyToken, requireRole } = require('../Middleware/auth');

// Todas las rutas de asistencia requieren estar autenticado
router.use(verifyToken);

// GET /api/attendance/students/list  – lista de estudiantes para el select del modal
// (debe ir ANTES de /:id para que Express no la confunda con un id)
router.get('/students/list', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.id, u.nombre || ' ' || u.apellido AS nombre, s.rut, c.nombre AS curso
      FROM students s
      JOIN users   u ON u.id = s.user_id
      JOIN courses c ON c.id = s.curso_id
      ORDER BY u.apellido, u.nombre
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/attendance/students/list', err.message);
    res.status(500).json({ error: 'Error al obtener estudiantes' });
  }
});

// GET /api/attendance  – todos los registros de asistencia con datos del estudiante
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.student_id,
        u.nombre || ' ' || u.apellido AS nombre,
        s.rut,
        c.nombre AS curso,
        a.fecha,
        a.estado
      FROM attendance a
      INNER JOIN students s ON s.id = a.student_id
      INNER JOIN users    u ON u.id = s.user_id
      INNER JOIN courses  c ON c.id = s.curso_id
      ORDER BY a.fecha DESC, u.apellido ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/attendance', err.message);
    res.status(500).json({ error: 'Error al obtener asistencia' });
  }
});

// GET /api/attendance/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.student_id,
        u.nombre || ' ' || u.apellido AS nombre,
        s.rut,
        c.nombre AS curso,
        a.fecha,
        a.estado
      FROM attendance a
      INNER JOIN students s ON s.id = a.student_id
      INNER JOIN users    u ON u.id = s.user_id
      INNER JOIN courses  c ON c.id = s.curso_id
      WHERE a.id = $1
    `, [req.params.id]);

    if (!result.rows.length)
      return res.status(404).json({ error: 'Registro no encontrado' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('GET /api/attendance/:id', err.message);
    res.status(500).json({ error: 'Error al obtener registro' });
  }
});

// POST /api/attendance  – crear registro de asistencia
router.post('/', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { student_id, fecha, estado } = req.body;
    if (!student_id || !fecha || !estado)
      return res.status(400).json({ error: 'student_id, fecha y estado son obligatorios' });

    const result = await pool.query(`
      INSERT INTO attendance (student_id, fecha, estado)
      VALUES ($1, $2, $3) RETURNING *
    `, [student_id, fecha, estado]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /api/attendance', err.message);
    res.status(500).json({ error: 'Error al crear registro' });
  }
});

// PUT /api/attendance/:id  – actualizar registro
router.put('/:id', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { student_id, fecha, estado } = req.body;
    if (!fecha || !estado)
      return res.status(400).json({ error: 'fecha y estado son obligatorios' });

    const result = await pool.query(`
      UPDATE attendance SET student_id=COALESCE($1, student_id), fecha=$2, estado=$3
      WHERE id=$4 RETURNING *
    `, [student_id || null, fecha, estado, req.params.id]);

    if (!result.rows.length)
      return res.status(404).json({ error: 'Registro no encontrado' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /api/attendance/:id', err.message);
    res.status(500).json({ error: 'Error al actualizar registro' });
  }
});

// DELETE /api/attendance/:id
router.delete('/:id', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM attendance WHERE id=$1 RETURNING id', [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Registro no encontrado' });

    res.json({ mensaje: 'Registro eliminado', id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/attendance/:id', err.message);
    res.status(500).json({ error: 'Error al eliminar registro' });
  }
});

module.exports = router;
