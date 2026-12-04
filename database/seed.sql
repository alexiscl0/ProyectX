-- ============================================================
--  ParkPro - Datos iniciales (seed)
--  Se puede ejecutar varias veces sin duplicar registros.
-- ============================================================

INSERT INTO precios (tipo_vehiculo, modalidad, precio) VALUES
    ('moto',   'diario',    5.00),
    ('auto',   'diario',   10.00),
    ('camion', 'diario',   15.00),
    ('moto',   'mensual', 100.00),
    ('auto',   'mensual', 200.00),
    ('camion', 'mensual', 300.00),
    ('moto',   'anual',  1000.00),
    ('auto',   'anual',  2000.00),
    ('camion', 'anual',  3000.00)
ON CONFLICT (tipo_vehiculo, modalidad)
DO UPDATE SET precio = EXCLUDED.precio;
