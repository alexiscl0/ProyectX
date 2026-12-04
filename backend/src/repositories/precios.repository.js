import { query } from '../database/pool.js';
import { buildUpdateQuery } from '../utils/sql.js';

const TABLE = 'precios';
const COLUMNS = 'id, tipo_vehiculo, modalidad, precio';
const EDITABLE_COLUMNS = ['tipo_vehiculo', 'modalidad', 'precio'];

export const findAll = async () => {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM ${TABLE} ORDER BY tipo_vehiculo, modalidad`,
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

export const findByTipoModalidad = async (tipoVehiculo, modalidad, excludeId = null) => {
  const { rows } = excludeId
    ? await query(
        `SELECT ${COLUMNS} FROM ${TABLE}
         WHERE tipo_vehiculo = $1 AND modalidad = $2 AND id <> $3`,
        [tipoVehiculo, modalidad, excludeId],
      )
    : await query(
        `SELECT ${COLUMNS} FROM ${TABLE}
         WHERE tipo_vehiculo = $1 AND modalidad = $2`,
        [tipoVehiculo, modalidad],
      );
  return rows[0] || null;
};

export const create = async (data) => {
  const { rows } = await query(
    `INSERT INTO ${TABLE} (tipo_vehiculo, modalidad, precio)
     VALUES ($1, $2, $3)
     RETURNING ${COLUMNS}`,
    [data.tipo_vehiculo, data.modalidad, data.precio],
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
