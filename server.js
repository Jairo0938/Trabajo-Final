const express = require('express');
const cors = require('cors');
const path = require('path');

require('dotenv').config();

const authRoutes       = require('./Backend/Routes/auth');
const newsRoutes       = require('./Backend/Routes/news');
const studentRoutes    = require('./Backend/Routes/students');
const gradeRoutes      = require('./Backend/Routes/grades');
const bookRoutes       = require('./Backend/Routes/books');
const attendanceRoutes = require('./Backend/Routes/attendance');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'Public')));

app.use('/api/auth',       authRoutes);
app.use('/api/news',       newsRoutes);
app.use('/api/students',   studentRoutes);
app.use('/api/grades',     gradeRoutes);
app.use('/api/books',      bookRoutes);
app.use('/api/attendance', attendanceRoutes);

app.get('/', (req, res) => {
    res.json({ mensaje: 'API Colegio San Martín funcionando' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor iniciado en puerto ${PORT}`);
});