-- Ejecutar este script UNA VEZ contra la base de datos existente
-- para agregar las columnas que necesita notas.html y que faltan
-- en la tabla "grades" original.

ALTER TABLE grades ADD COLUMN IF NOT EXISTS tipo VARCHAR(50);
ALTER TABLE grades ADD COLUMN IF NOT EXISTS descripcion TEXT;
