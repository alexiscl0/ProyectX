import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import { env } from '../config/env.js';
import { pool, query } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const databaseDir = path.resolve(__dirname, '../../../database');

/**
 * En PostgreSQL local la base de datos puede no existir todavía.
 * Se conecta a "postgres" y la crea si es necesario.
 * En Supabase (DATABASE_URL) se asume que ya existe.
 */
const asegurarBaseDeDatos = async () => {
  if (env.db.connectionString) {
    return;
  }

  const admin = new pg.Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
  });

  await admin.connect();

  try {
    const existe = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [env.db.database],
    );

    if (existe.rowCount === 0) {
      const nombreSeguro = `"${env.db.database.replace(/"/g, '""')}"`;
      await admin.query(`CREATE DATABASE ${nombreSeguro}`);
      console.log(`[db:init] Base de datos "${env.db.database}" creada.`);
    }
  } finally {
    await admin.end();
  }
};

const ejecutarArchivo = async (nombre) => {
  const ruta = path.join(databaseDir, nombre);
  const sql = await fs.readFile(ruta, 'utf8');
  await query(sql);
  console.log(`[db:init] Ejecutado ${nombre}`);
};

const crearUsuarioDemo = async ({ nombre, email, password, telefono, rol }) => {
  const existente = await query('SELECT id FROM usuarios WHERE email = $1', [email]);
  if (existente.rowCount > 0) {
    console.log(`[db:init] Usuario ${email} ya existe, se omite.`);
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  await query(
    `INSERT INTO usuarios (nombre, email, password, telefono, rol)
     VALUES ($1, $2, $3, $4, $5)`,
    [nombre, email, hash, telefono, rol],
  );
  console.log(`[db:init] Usuario demo creado: ${email} / ${password}`);
};

const crearDatosDemo = async () => {
  const usuario = await query(
    "SELECT id FROM usuarios WHERE email = 'demo@parkpro.com'",
  );
  if (usuario.rowCount === 0) {
    return;
  }

  const usuarioId = usuario.rows[0].id;

  let vehiculo = await query(
    'SELECT id FROM vehiculos WHERE usuario_id = $1 LIMIT 1',
    [usuarioId],
  );

  let vehiculoId;
  if (vehiculo.rowCount === 0) {
    const insertado = await query(
      `INSERT INTO vehiculos (usuario_id, tipo, marca, modelo, placa, color)
       VALUES ($1, 'auto', 'Toyota', 'Corolla', 'DEMO-123', 'Blanco')
       RETURNING id`,
      [usuarioId],
    );
    vehiculoId = insertado.rows[0].id;
    console.log('[db:init] Vehículo demo creado (DEMO-123).');
  } else {
    vehiculoId = vehiculo.rows[0].id;
  }

  const reserva = await query(
    'SELECT id FROM reservas WHERE usuario_id = $1 LIMIT 1',
    [usuarioId],
  );

  if (reserva.rowCount === 0) {
    const precio = await query(
      "SELECT precio FROM precios WHERE tipo_vehiculo = 'auto' AND modalidad = 'mensual'",
    );
    const hoy = new Date();
    const inicio = hoy.toISOString().slice(0, 10);
    const finDate = new Date(hoy);
    finDate.setMonth(finDate.getMonth() + 1);
    const fin = finDate.toISOString().slice(0, 10);

    await query(
      `INSERT INTO reservas
         (codigo, usuario_id, vehiculo_id, tipo_espacio, modalidad,
          fecha_inicio, fecha_fin, precio, estado, notas)
       VALUES ('PKP-DEMO01', $1, $2, 'auto', 'mensual', $3, $4, $5, 'activa',
               'Reserva de demostración')`,
      [usuarioId, vehiculoId, inicio, fin, precio.rows[0].precio],
    );
    console.log('[db:init] Reserva demo creada (PKP-DEMO01).');
  }
};

const main = async () => {
  try {
    await asegurarBaseDeDatos();
    await ejecutarArchivo('schema.sql');
    await ejecutarArchivo('seed.sql');

    await crearUsuarioDemo({
      nombre: 'Usuario Demo',
      email: 'demo@parkpro.com',
      password: 'demo123',
      telefono: '999111222',
      rol: 'cliente',
    });

    await crearUsuarioDemo({
      nombre: 'Administrador ParkPro',
      email: 'admin@parkpro.com',
      password: 'admin123',
      telefono: '999333444',
      rol: 'admin',
    });

    await crearDatosDemo();

    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*) FROM usuarios) AS usuarios,
        (SELECT COUNT(*) FROM vehiculos) AS vehiculos,
        (SELECT COUNT(*) FROM reservas) AS reservas,
        (SELECT COUNT(*) FROM precios) AS precios
    `);

    console.log('[db:init] Base de datos lista:', rows[0]);
  } catch (error) {
    console.error('[db:init] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

main();
