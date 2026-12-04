import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

// Las columnas DATE se devuelven como "YYYY-MM-DD" en lugar de un objeto Date.
// Así se evitan desfases de un día según la zona horaria del servidor.
pg.types.setTypeParser(1082, (value) => value);

const poolConfig = env.db.connectionString
  ? { connectionString: env.db.connectionString }
  : {
      host: env.db.host,
      port: env.db.port,
      database: env.db.database,
      user: env.db.user,
      password: env.db.password,
    };

// Supabase y la mayoría de proveedores cloud requieren SSL.
if (env.db.ssl) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

export const pool = new Pool(poolConfig);

pool.on('error', (error) => {
  console.error('[db] Error inesperado en el pool de PostgreSQL:', error.message);
});

export const query = (text, params = []) => pool.query(text, params);

/**
 * Ejecuta varias consultas dentro de una transacción.
 * Si el callback lanza un error, se hace ROLLBACK automáticamente.
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const testConnection = async () => {
  const result = await query('SELECT NOW() AS ahora');
  return result.rows[0].ahora;
};
