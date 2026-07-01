const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { verifyToken, requireRole } = require('../Middleware/auth');

// Todas las rutas de notas requieren estar autenticado
router.use(verifyToken);

// GET /api/grades/students/list  – lista de estudiantes para el select del modal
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
    console.error('GET /api/grades/students/list', err.message);
    res.status(500).json({ error: 'Error al obtener estudiantes' });
  }
});

// GET /api/grades  – todas las notas con datos del estudiante
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        g.id,
        g.student_id,
        u.nombre || ' ' || u.apellido AS nombre,
        s.rut,
        c.nombre AS curso,
        g.asignatura,
        g.tipo,
        g.descripcion,
        g.nota,
        g.fecha
      FROM grades g
      INNER JOIN students s ON s.id = g.student_id
      INNER JOIN users    u ON u.id = s.user_id
      INNER JOIN courses  c ON c.id = s.curso_id
      ORDER BY g.fecha DESC, u.apellido ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/grades', err.message);
    res.status(500).json({ error: 'Error al obtener notas' });
  }
});

// GET /api/grades/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        g.id,
        g.student_id,
        u.nombre || ' ' || u.apellido AS nombre,
        s.rut,
        c.nombre AS curso,
        g.asignatura,
        g.tipo,
        g.descripcion,
        g.nota,
        g.fecha
      FROM grades g
      INNER JOIN students s ON s.id = g.student_id
      INNER JOIN users    u ON u.id = s.user_id
      INNER JOIN courses  c ON c.id = s.curso_id
      WHERE g.id = $1
    `, [req.params.id]);

    if (!result.rows.length)
      return res.status(404).json({ error: 'Nota no encontrada' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('GET /api/grades/:id', err.message);
    res.status(500).json({ error: 'Error al obtener nota' });
  }
});

// POST /api/grades  – crear nota
router.post('/', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { student_id, teacher_id, asignatura, tipo, descripcion, nota, fecha } = req.body;
    if (!student_id || !asignatura || nota === undefined || !fecha)
      return res.status(400).json({ error: 'student_id, asignatura, nota y fecha son obligatorios' });

    const result = await pool.query(`
      INSERT INTO grades (student_id, teacher_id, asignatura, tipo, descripcion, nota, fecha)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
    `, [student_id, teacher_id || null, asignatura, tipo || null, descripcion || null, nota, fecha]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /api/grades', err.message);
    res.status(500).json({ error: 'Error al crear nota' });
  }
});

// PUT /api/grades/:id  – actualizar nota
router.put('/:id', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { student_id, asignatura, tipo, descripcion, nota, fecha } = req.body;
    if (!asignatura || nota === undefined || !fecha)
      return res.status(400).json({ error: 'asignatura, nota y fecha son obligatorios' });

    const result = await pool.query(`
      UPDATE grades SET student_id=COALESCE($1, student_id), asignatura=$2, tipo=$3, descripcion=$4, nota=$5, fecha=$6
      WHERE id=$7 RETURNING *
    `, [student_id || null, asignatura, tipo || null, descripcion || null, nota, fecha, req.params.id]);

    if (!result.rows.length)
      return res.status(404).json({ error: 'Nota no encontrada' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /api/grades/:id', err.message);
    res.status(500).json({ error: 'Error al actualizar nota' });
  }
});

// DELETE /api/grades/:id
router.delete('/:id', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM grades WHERE id=$1 RETURNING id', [req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Nota no encontrada' });

    res.json({ mensaje: 'Nota eliminada', id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/grades/:id', err.message);
    res.status(500).json({ error: 'Error al eliminar nota' });
  }
});

module.exports = router;