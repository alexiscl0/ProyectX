import { query } from '../database/pool.js';
import { buildUpdateQuery } from '../utils/sql.js';

const TABLE = 'vehiculos';
const COLUMNS = 'id, usuario_id, tipo, marca, modelo, placa, color, fecha_registro';
const EDITABLE_COLUMNS = ['tipo', 'marca', 'modelo', 'placa', 'color', 'usuario_id'];

export const findAll = async ({ usuarioId } = {}) => {
  if (usuarioId) {
    const { rows } = await query(
      `SELECT ${COLUMNS} FROM ${TABLE} WHERE usuario_id = $1 ORDER BY id ASC`,
      [usuarioId],
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY id ASC`,
  );
  return rows;
};

export const findById = async (id) => {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM ${TABLE} WHERE id = $1`,
    [id],
  );
  return rows[0] || null;
};

export const findByPlaca = async (placa, excludeId = null) => {
  const { rows } = excludeId
    ? await query(
        `SELECT ${COLUMNS} FROM ${TABLE} WHERE placa = $1 AND id <> $2`,
        [placa, excludeId],
      )
    : await query(`SELECT ${COLUMNS} FROM ${TABLE} WHERE placa = $1`, [placa]);
  return rows[0] || null;
};

export const create = async (data) => {
  const { rows } = await query(
    `INSERT INTO ${TABLE} (usuario_id, tipo, marca, modelo, placa, color)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [
      data.usuario_id,
      data.tipo,
      data.marca,
      data.modelo,
      data.placa,
      data.color ?? null,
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
    statement.text.replace('RETURNING *', `RETURNING ${COLUMNS}`),
    statement.values,
  );
  return rows[0] || null;
};

export const remove = async (id) => {
  const { rows } = await query(
    `DELETE FROM ${TABLE} WHERE id = $1 RETURNING ${COLUMNS}`,
    [id],
  );
  return rows[0] || null;
};
