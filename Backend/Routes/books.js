const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, requireRole } = require('../Middleware/auth');

// Todas las rutas de biblioteca requieren estar autenticado
router.use(verifyToken);

/* ─────────────────────────────────────────
   LIBROS
───────────────────────────────────────── */

// GET /api/books  – todos los libros con disponibles calculados
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        b.id,
        b.titulo,
        b.autor,
        b.isbn,
        b.cantidad,
        b.cantidad - COUNT(l.id) FILTER (WHERE l.estado = 'Prestado') AS disponibles
      FROM books b
      LEFT JOIN loans l ON l.book_id = b.id
      GROUP BY b.id
      ORDER BY b.titulo ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/books', err.message);
    res.status(500).json({ error: 'Error al obtener libros' });
  }
});



// POST /api/books  – crear libro
router.post('/', requireRole('administrador'), async (req, res) => {
  try {
    const { titulo, autor, isbn, cantidad } = req.body;
    if (!titulo || !cantidad)
      return res.status(400).json({ error: 'titulo y cantidad son obligatorios' });

    const result = await pool.query(
      `INSERT INTO books (titulo, autor, isbn, cantidad)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [titulo, autor || null, isbn || null, cantidad]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /api/books', err.message);
    res.status(500).json({ error: 'Error al crear libro' });
  }
});

// PUT /api/books/:id  – actualizar libro
router.put('/:id', requireRole('administrador'), async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, autor, isbn, cantidad } = req.body;
    if (!titulo || !cantidad)
      return res.status(400).json({ error: 'titulo y cantidad son obligatorios' });

    const result = await pool.query(
      `UPDATE books SET titulo=$1, autor=$2, isbn=$3, cantidad=$4
       WHERE id=$5 RETURNING *`,
      [titulo, autor || null, isbn || null, cantidad, id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Libro no encontrado' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /api/books/:id', err.message);
    res.status(500).json({ error: 'Error al actualizar libro' });
  }
});

// DELETE /api/books/:id
router.delete('/:id', requireRole('administrador'), async (req, res) => {
  try {
    const { id } = req.params;

    const activos = await pool.query(
      `SELECT id FROM loans WHERE book_id=$1 AND estado='Prestado'`, [id]
    );
    if (activos.rows.length)
      return res.status(409).json({ error: 'El libro tiene préstamos activos, no se puede eliminar' });

    await pool.query('DELETE FROM loans WHERE book_id=$1', [id]);
    const result = await pool.query('DELETE FROM books WHERE id=$1 RETURNING id', [id]);
    if (!result.rows.length)
      return res.status(404).json({ error: 'Libro no encontrado' });

    res.json({ mensaje: 'Libro eliminado', id });
  } catch (err) {
    console.error('DELETE /api/books/:id', err.message);
    res.status(500).json({ error: 'Error al eliminar libro' });
  }
});

/* ─────────────────────────────────────────
   PRÉSTAMOS
───────────────────────────────────────── */

// GET /api/books/loans/active  – préstamos activos (Prestado)
router.get('/loans/active', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        l.id,
        l.fecha_prestamo,
        l.fecha_devolucion,
        l.estado,
        b.id   AS book_id,
        b.titulo,
        b.autor,
        u.nombre || ' ' || u.apellido AS estudiante,
        s.rut,
        c.nombre AS curso
      FROM loans l
      JOIN books   b ON b.id = l.book_id
      JOIN students s ON s.id = l.student_id
      JOIN users   u ON u.id = s.user_id
      JOIN courses c ON c.id = s.curso_id
      WHERE l.estado = 'Prestado'
      ORDER BY l.fecha_devolucion ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/books/loans/active', err.message);
    res.status(500).json({ error: 'Error al obtener préstamos activos' });
  }
});

// GET /api/books/loans/history  – historial (Devuelto)
router.get('/loans/history', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        l.id,
        l.fecha_prestamo,
        l.fecha_devolucion,
        l.estado,
        b.titulo,
        b.autor,
        u.nombre || ' ' || u.apellido AS estudiante,
        s.rut,
        c.nombre AS curso
      FROM loans l
      JOIN books    b ON b.id = l.book_id
      JOIN students s ON s.id = l.student_id
      JOIN users    u ON u.id = s.user_id
      JOIN courses  c ON c.id = s.curso_id
      WHERE l.estado = 'Devuelto'
      ORDER BY l.fecha_devolucion DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /api/books/loans/history', err.message);
    res.status(500).json({ error: 'Error al obtener historial' });
  }
});

// POST /api/books/loans  – registrar préstamo
router.post('/loans', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { student_id, book_id, fecha_prestamo, fecha_devolucion } = req.body;
    if (!student_id || !book_id || !fecha_devolucion)
      return res.status(400).json({ error: 'student_id, book_id y fecha_devolucion son obligatorios' });

    // Verificar disponibilidad
    const dispResult = await pool.query(`
      SELECT b.cantidad - COUNT(l.id) FILTER (WHERE l.estado='Prestado') AS disponibles
      FROM books b
      LEFT JOIN loans l ON l.book_id = b.id
      WHERE b.id = $1
      GROUP BY b.id
    `, [book_id]);

    if (!dispResult.rows.length)
      return res.status(404).json({ error: 'Libro no encontrado' });

    if (parseInt(dispResult.rows[0].disponibles) <= 0)
      return res.status(409).json({ error: 'No hay copias disponibles' });

    const hoy = fecha_prestamo || new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `INSERT INTO loans (student_id, book_id, fecha_prestamo, fecha_devolucion, estado)
       VALUES ($1, $2, $3, $4, 'Prestado') RETURNING *`,
      [student_id, book_id, hoy, fecha_devolucion]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /api/books/loans', err.message);
    res.status(500).json({ error: 'Error al registrar préstamo' });
  }
});

// PATCH /api/books/loans/:id/return  – devolver libro
router.patch('/loans/:id/return', requireRole('profesor', 'administrador'), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE loans SET estado='Devuelto'
       WHERE id=$1 AND estado='Prestado' RETURNING *`,
      [id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Préstamo no encontrado o ya devuelto' });

    res.json({ mensaje: 'Devolución registrada', loan: result.rows[0] });
  } catch (err) {
    console.error('PATCH /api/books/loans/:id/return', err.message);
    res.status(500).json({ error: 'Error al registrar devolución' });
  }
});

// GET /api/books/students/list  – lista de estudiantes para el select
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
    console.error('GET /api/books/students/list', err.message);
    res.status(500).json({ error: 'Error al obtener estudiantes' });
  }
});

// GET /api/books/:id  – un libro con sus préstamos activos
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const bookResult = await pool.query(`
      SELECT
        b.id, b.titulo, b.autor, b.isbn, b.cantidad,
        b.cantidad - COUNT(l.id) FILTER (WHERE l.estado = 'Prestado') AS disponibles
      FROM books b
      LEFT JOIN loans l ON l.book_id = b.id
      WHERE b.id = $1
      GROUP BY b.id
    `, [id]);

    if (!bookResult.rows.length)
      return res.status(404).json({ error: 'Libro no encontrado' });

    const loansResult = await pool.query(`
      SELECT
        l.id, l.fecha_prestamo, l.fecha_devolucion, l.estado,
        u.nombre || ' ' || u.apellido AS estudiante,
        s.rut,
        c.nombre AS curso
      FROM loans l
      JOIN students s  ON s.id = l.student_id
      JOIN users u     ON u.id = s.user_id
      JOIN courses c   ON c.id = s.curso_id
      WHERE l.book_id = $1 AND l.estado = 'Prestado'
      ORDER BY l.fecha_prestamo DESC
    `, [id]);

    res.json({ ...bookResult.rows[0], prestamos_activos: loansResult.rows });
  } catch (err) {
    console.error('GET /api/books/:id', err.message);
    res.status(500).json({ error: 'Error al obtener libro' });
  }
});

module.exports = router;