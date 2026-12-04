import { query } from '../database/pool.js';
import { buildUpdateQuery } from '../utils/sql.js';

const TABLE = 'usuarios';
const PUBLIC_COLUMNS = 'id, nombre, email, telefono, rol, fecha_registro';
const EDITABLE_COLUMNS = ['nombre', 'email', 'password', 'telefono', 'rol'];

export const findAll = async () => {
  const { rows } = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM ${TABLE} ORDER BY id ASC`,
  );
  return rows;
};

export const findById = async (id) => {
  const { rows } = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM ${TABLE} WHERE id = $1`,
    [id],
  );
  return rows[0] || null;
};

export const findAuthByEmail = async (email) => {
  const { rows } = await query(
    `SELECT id, nombre, email, password, telefono, rol, fecha_registro
     FROM ${TABLE} WHERE email = $1`,
    [email],
  );
  return rows[0] || null;
};

export const findByEmail = async (email) => {
  const { rows } = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM ${TABLE} WHERE email = $1`,
    [email],
  );
  return rows[0] || null;
};

export const create = async (data) => {
  const { rows } = await query(
    `INSERT INTO ${TABLE} (nombre, email, password, telefono, rol)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${PUBLIC_COLUMNS}`,
    [
      data.nombre,
      data.email,
      data.password,
      data.telefono ?? null,
      data.rol ?? 'cliente',
    ],
  );
  return rows[0];
};

export const update = async (id, data) => {
  const statement = buildUpdateQuery(TABLE, id, data, EDITABLE_COLUMNS);
  if (!statement) {
    return findById(id);
  }
  const { rows } = await query(
    `${statement.text.replace('RETURNING *', `RETURNING ${PUBLIC_COLUMNS}`)}`,
    statement.values,
  );
  return rows[0] || null;
};

export const remove = async (id) => {
  const { rows } = await query(
    `DELETE FROM ${TABLE} WHERE id = $1 RETURNING ${PUBLIC_COLUMNS}`,
    [id],
  );
  return rows[0] || null;
};

export const updatePassword = async (id, passwordHash) => {
  await query(`UPDATE ${TABLE} SET password = $1 WHERE id = $2`, [passwordHash, id]);
};
