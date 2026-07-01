const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, requireRole } = require('../Middleware/auth');

// GET /api/news  – público (cualquiera puede ver noticias)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT *
            FROM news
            ORDER BY fecha_publicacion DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error obteniendo noticias' });
    }
});

// GET /api/news/:id
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM news WHERE id = $1', [req.params.id]);
        if (!result.rows.length)
            return res.status(404).json({ error: 'Noticia no encontrada' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error obteniendo noticia' });
    }
});

// POST /api/news  – solo administrador y profesor pueden publicar
router.post('/', verifyToken, requireRole('administrador', 'profesor'), async (req, res) => {
    try {
        const { titulo, contenido, icono } = req.body;
        if (!titulo || !contenido)
            return res.status(400).json({ error: 'titulo y contenido son obligatorios' });

        const result = await pool.query(
            `INSERT INTO news (titulo, contenido, icono) VALUES ($1, $2, $3) RETURNING *`,
            [titulo.trim(), contenido.trim(), icono || '📰']
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al crear noticia' });
    }
});

// PUT /api/news/:id  – solo administrador y profesor
router.put('/:id', verifyToken, requireRole('administrador', 'profesor'), async (req, res) => {
    try {
        const { titulo, contenido, icono } = req.body;
        if (!titulo || !contenido)
            return res.status(400).json({ error: 'titulo y contenido son obligatorios' });

        const result = await pool.query(
            `UPDATE news SET titulo=$1, contenido=$2, icono=$3 WHERE id=$4 RETURNING *`,
            [titulo.trim(), contenido.trim(), icono || '📰', req.params.id]
        );
        if (!result.rows.length)
            return res.status(404).json({ error: 'Noticia no encontrada' });

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al actualizar noticia' });
    }
});

// DELETE /api/news/:id  – solo administrador
router.delete('/:id', verifyToken, requireRole('administrador'), async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM news WHERE id=$1 RETURNING id', [req.params.id]
        );
        if (!result.rows.length)
            return res.status(404).json({ error: 'Noticia no encontrada' });

        res.json({ mensaje: 'Noticia eliminada', id: req.params.id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al eliminar noticia' });
    }
});

module.exports = router;