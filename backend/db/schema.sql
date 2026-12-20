-- Tabla posts: se recrea vacía en cada db:setup.
DROP TABLE IF EXISTS posts;

CREATE TABLE posts (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre      varchar(100) NOT NULL,
    descripcion varchar(500) NOT NULL,
    CONSTRAINT  posts_nombre_not_blank CHECK (btrim(nombre) <> ''),
    CONSTRAINT  posts_descripcion_not_blank CHECK (btrim(descripcion) <> '')
);
