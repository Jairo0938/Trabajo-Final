CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    nivel VARCHAR(20) NOT NULL
);

CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    curso_id INTEGER REFERENCES courses(id),
    rut VARCHAR(12) UNIQUE
);

CREATE TABLE teachers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    especialidad VARCHAR(100)
);

CREATE TABLE guardians (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id)
);

CREATE TABLE student_guardian (
    student_id INTEGER REFERENCES students(id),
    guardian_id INTEGER REFERENCES guardians(id),
    PRIMARY KEY(student_id, guardian_id)
);

CREATE TABLE news (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    contenido TEXT NOT NULL,
    fecha_publicacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    autor VARCHAR(150),
    isbn VARCHAR(50),
    cantidad INTEGER DEFAULT 1
);

CREATE TABLE loans (
    id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES students(id),
    book_id INTEGER REFERENCES books(id),
    fecha_prestamo DATE,
    fecha_devolucion DATE,
    estado VARCHAR(20)
);

CREATE TABLE grades (
    id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES students(id),
    teacher_id INTEGER REFERENCES teachers(id),
    asignatura VARCHAR(100),
    nota NUMERIC(3,1),
    fecha DATE
);

CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES students(id),
    fecha DATE,
    estado VARCHAR(20)
);


INSERT INTO users (nombre, apellido, correo, password, rol) VALUES
('Carlos', 'Muñoz', 'admin@colegio.cl', 'Colegio2026', 'administrador'),
('María', 'González', 'maria.gonzalez@colegio.cl', 'Colegio2026', 'profesor'),
('Pedro', 'Rojas', 'pedro.rojas@colegio.cl', 'Colegio2026', 'profesor'),
('Juan', 'Pérez', 'juan.perez@colegio.cl', 'Colegio2026', 'estudiante'),
('Ana', 'Soto', 'ana.soto@colegio.cl', 'Colegio2026', 'estudiante'),
('Diego', 'Martínez', 'diego.martinez@colegio.cl', 'Colegio2026', 'estudiante'),
('Patricia', 'Pérez', 'patricia.perez@gmail.com', 'Colegio2026', 'apoderado'),
('Roberto', 'Soto', 'roberto.soto@gmail.com', 'Colegio2026', 'apoderado');

INSERT INTO courses (nombre, nivel) VALUES
('7A', '7° Básico'),
('8A', '8° Básico'),
('1M', '1° Medio'),
('2M', '2° Medio');


INSERT INTO students (user_id, curso_id, rut) VALUES
(4, 1, '20111222-3'),
(5, 1, '20222333-4'),
(6, 2, '20333444-5');

INSERT INTO teachers (user_id, especialidad) VALUES
(2, 'Matemáticas'),
(3, 'Lenguaje');

INSERT INTO guardians (user_id) VALUES
(7),
(8);

INSERT INTO student_guardian (student_id, guardian_id) VALUES
(1, 1),
(2, 2),
(3, 2);

INSERT INTO news (titulo, contenido) VALUES
(
'Inicio Año Escolar 2026',
'Se informa a toda la comunidad educativa que las clases comenzarán el día 5 de marzo.'
),
(
'Feria Científica',
'Los estudiantes participarán en la feria científica anual durante el mes de septiembre.'
),
(
'Torneo Deportivo',
'Se realizará un campeonato interescolar de fútbol y básquetbol.'
);

INSERT INTO books (titulo, autor, isbn, cantidad) VALUES
('Don Quijote de la Mancha', 'Miguel de Cervantes', '9788420412146', 5),
('Cien Años de Soledad', 'Gabriel García Márquez', '9780307474728', 4),
('Historia de Chile', 'Sergio Villalobos', '9789561118720', 6),
('Álgebra Básica', 'Aurelio Baldor', '9786071401908', 10),
('Física General', 'Héctor Pérez Montiel', '9786071505767', 8);

INSERT INTO loans (student_id, book_id, fecha_prestamo, fecha_devolucion, estado) VALUES
(1, 1, '2026-03-15', '2026-03-30', 'Devuelto'),
(2, 4, '2026-04-01', '2026-04-16', 'Prestado'),
(3, 2, '2026-04-05', '2026-04-20', 'Prestado');

INSERT INTO grades (student_id, teacher_id, asignatura, nota, fecha) VALUES
(1, 1, 'Matemáticas', 6.5, '2026-03-20'),
(1, 2, 'Lenguaje', 5.9, '2026-03-20'),
(2, 1, 'Matemáticas', 6.8, '2026-03-20'),
(2, 2, 'Lenguaje', 5.5, '2026-03-20'),
(3, 1, 'Matemáticas', 4.8, '2026-03-20'),
(3, 2, 'Lenguaje', 5.2, '2026-03-20');

INSERT INTO attendance (student_id, fecha, estado) VALUES
(1, '2026-05-01', 'Presente'),
(1, '2026-05-02', 'Presente'),
(1, '2026-05-03', 'Ausente'),

(2, '2026-05-01', 'Presente'),
(2, '2026-05-02', 'Presente'),
(2, '2026-05-03', 'Presente'),

(3, '2026-05-01', 'Ausente'),
(3, '2026-05-02', 'Justificado'),
(3, '2026-05-03', 'Presente');


