-- ============================================================
--  ParkPro - Esquema de base de datos PostgreSQL
--  Proyecto Integrador IDWEB
--
--  Tablas: usuarios, vehiculos, precios, reservas
--  Relaciones:
--    usuarios 1:N vehiculos
--    usuarios 1:N reservas
--    vehiculos 1:N reservas
--  Incluye PK, FK, UNIQUE, CHECK e índices.
-- ============================================================

-- ------------------------------------------------------------
-- Usuarios
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id              SERIAL PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password        VARCHAR(255) NOT NULL,
    telefono        VARCHAR(20),
    rol             VARCHAR(20) NOT NULL DEFAULT 'cliente',
    fecha_registro  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuarios_nombre  CHECK (LENGTH(TRIM(nombre)) >= 3),
    CONSTRAINT chk_usuarios_email   CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_usuarios_rol     CHECK (rol IN ('cliente', 'admin'))
);

-- ------------------------------------------------------------
-- Vehículos (pertenecen a un usuario)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehiculos (
    id              SERIAL PRIMARY KEY,
    usuario_id      INTEGER NOT NULL,
    tipo            VARCHAR(20) NOT NULL,
    marca           VARCHAR(50) NOT NULL,
    modelo          VARCHAR(50) NOT NULL,
    placa           VARCHAR(20) NOT NULL UNIQUE,
    color           VARCHAR(30),
    fecha_registro  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vehiculos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_vehiculos_tipo  CHECK (tipo IN ('moto', 'auto', 'camion')),
    CONSTRAINT chk_vehiculos_placa CHECK (placa = UPPER(placa))
);

-- ------------------------------------------------------------
-- Precios por tipo de vehículo y modalidad
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS precios (
    id              SERIAL PRIMARY KEY,
    tipo_vehiculo   VARCHAR(20) NOT NULL,
    modalidad       VARCHAR(20) NOT NULL,
    precio          NUMERIC(10, 2) NOT NULL,
    CONSTRAINT uq_precios_tipo_modalidad UNIQUE (tipo_vehiculo, modalidad),
    CONSTRAINT chk_precios_tipo      CHECK (tipo_vehiculo IN ('moto', 'auto', 'camion')),
    CONSTRAINT chk_precios_modalidad CHECK (modalidad IN ('diario', 'mensual', 'anual')),
    CONSTRAINT chk_precios_precio    CHECK (precio >= 0)
);

-- ------------------------------------------------------------
-- Reservas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reservas (
    id              SERIAL PRIMARY KEY,
    codigo          VARCHAR(20) NOT NULL UNIQUE,
    usuario_id      INTEGER NOT NULL,
    vehiculo_id     INTEGER NOT NULL,
    tipo_espacio    VARCHAR(20) NOT NULL,
    modalidad       VARCHAR(20) NOT NULL,
    fecha_inicio    DATE NOT NULL,
    fecha_fin       DATE NOT NULL,
    precio          NUMERIC(10, 2) NOT NULL,
    estado          VARCHAR(20) NOT NULL DEFAULT 'activa',
    notas           TEXT,
    fecha_creacion  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reservas_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_reservas_vehiculo
        FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_reservas_precio
        FOREIGN KEY (tipo_espacio, modalidad)
        REFERENCES precios (tipo_vehiculo, modalidad)
        ON UPDATE CASCADE,
    CONSTRAINT chk_reservas_tipo      CHECK (tipo_espacio IN ('moto', 'auto', 'camion')),
    CONSTRAINT chk_reservas_modalidad CHECK (modalidad IN ('diario', 'mensual', 'anual')),
    CONSTRAINT chk_reservas_estado    CHECK (estado IN ('activa', 'cancelada', 'finalizada')),
    CONSTRAINT chk_reservas_precio    CHECK (precio >= 0),
    CONSTRAINT chk_reservas_fechas    CHECK (fecha_fin >= fecha_inicio)
);

-- ------------------------------------------------------------
-- Índices para consultas frecuentes
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_vehiculos_usuario ON vehiculos (usuario_id);
CREATE INDEX IF NOT EXISTS idx_reservas_usuario  ON reservas (usuario_id);
CREATE INDEX IF NOT EXISTS idx_reservas_vehiculo ON reservas (vehiculo_id);
CREATE INDEX IF NOT EXISTS idx_reservas_estado   ON reservas (estado);
CREATE INDEX IF NOT EXISTS idx_reservas_fechas   ON reservas (fecha_inicio, fecha_fin);
