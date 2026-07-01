const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken } = require('../Middleware/auth');

router.get('/', verifyToken, async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                s.id,
                u.nombre,
                u.apellido,
                c.nombre AS curso,
                s.rut
            FROM students s
            INNER JOIN users u
                ON u.id = s.user_id
            INNER JOIN courses c
                ON c.id = s.curso_id
        `);

        res.json(result.rows);

    } catch (error) {

        console.error(error);
        res.status(500).json(error);
    }

});

module.exports = router;