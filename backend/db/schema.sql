-- Tabla posts: se recrea vacía en cada db:setup.
DROP TABLE IF EXISTS posts;

-- \S = un carácter que no es espacio en blanco: rechaza textos con solo espacios, tabs o saltos de línea.
-- deleted_at es el borrado lógico: el post sigue en la tabla, con la fecha en que se borró.
CREATE TABLE posts (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre      varchar(100) NOT NULL,
    descripcion varchar(500) NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    deleted_at  timestamptz,
    CONSTRAINT  posts_nombre_not_blank CHECK (nombre ~ '\S'),
    CONSTRAINT  posts_descripcion_not_blank CHECK (descripcion ~ '\S'),
    CONSTRAINT  posts_deleted_after_created CHECK (deleted_at IS NULL OR deleted_at >= created_at)
);

-- Ni el nombre ni la descripción se repiten entre los posts activos, sin distinguir mayúsculas ni
-- espacios en los bordes. Son índices parciales: un post borrado no cuenta, y su nombre se puede volver a usar.
CREATE UNIQUE INDEX posts_nombre_unique ON posts (lower(btrim(nombre))) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX posts_descripcion_unique ON posts (lower(btrim(descripcion))) WHERE deleted_at IS NULL;
