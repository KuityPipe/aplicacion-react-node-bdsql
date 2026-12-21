-- Datos de prueba: un pequeño blog de QA, con nombres y descripciones distintos y fechas escalonadas.
INSERT INTO posts (nombre, descripcion, created_at) VALUES
    ('Pirámide de pruebas en la práctica',
     'Cuántos tests unitarios, de integración y end-to-end conviene tener, y por qué la base de la pirámide es la más ancha.',
     '2026-11-03 09:10:00-03'),
    ('Selectores resistentes en Playwright',
     'Buscar por rol y por etiqueta en vez de clases CSS: así los tests sobreviven a un cambio de diseño.',
     '2026-11-10 18:45:00-03'),
    ('Tests flaky: un síntoma, no un castigo',
     'Un test que a veces falla esconde una condición de carrera o un dato compartido. Reintentarlo solo lo tapa.',
     '2026-11-17 12:30:00-03'),
    ('Contratos de API con pytest',
     'Probar la API desde afuera, como cualquier cliente, permite cambiar el backend sin tocar una línea de los tests.',
     '2026-11-24 08:05:00-03'),
    ('Cobertura no es calidad',
     'Un 100 % de líneas cubiertas no dice si las aserciones tienen sentido: cada test hay que verlo fallar al menos una vez.',
     '2026-12-01 16:20:00-03');
