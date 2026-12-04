import { query } from '../database/pool.js';
import { buildUpdateQuery } from '../utils/sql.js';

const TABLE = 'reservas';
const COLUMNS = `r.id, r.codigo, r.usuario_id, r.vehiculo_id, r.tipo_espacio,
  r.modalidad, r.fecha_inicio, r.fecha_fin, r.precio, r.estado, r.notas,
  r.fecha_creacion, v.marca, v.modelo, v.placa`;
const EDITABLE_COLUMNS = [
  'vehiculo_id',
  'tipo_espacio',
  'modalidad',
  'fecha_inicio',
  'fecha_fin',
  'precio',
  'estado',
  'notas',
];

const BASE_SELECT = `SELECT ${COLUMNS}
  FROM ${TABLE} r
  JOIN vehiculos v ON v.id = r.vehiculo_id`;

export const findAll = async ({ usuarioId, estado } = {}) => {
  const filters = [];
  const values = [];

  if (usuarioId) {
    values.push(usuarioId);
    filters.push(`r.usuario_id = $${values.length}`);
  }

  if (estado) {
    values.push(estado);
    filters.push(`r.estado = $${values.length}`);
  }

  const where = filters.length ? ` WHERE ${filters.join(' AND ')}` : '';
  const { rows } = await query(
    `${BASE_SELECT}${where} ORDER BY r.fecha_creacion DESC`,
    values,
  );
  return rows;
};

export const findById = async (id) => {
  const { rows } = await query(`${BASE_SELECT} WHERE r.id = $1`, [id]);
  return rows[0] || null;
};

export const findByCodigo = async (codigo) => {
  const { rows } = await query(`${BASE_SELECT} WHERE r.codigo = $1`, [codigo]);
  return rows[0] || null;
};

export const create = async (data) => {
  const { rows } = await query(
    `INSERT INTO ${TABLE}
       (codigo, usuario_id, vehiculo_id, tipo_espacio, modalidad,
        fecha_inicio, fecha_fin, precio, estado, notas)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      data.codigo,
      data.usuario_id,
      data.vehiculo_id,
      data.tipo_espacio,
      data.modalidad,
      data.fecha_inicio,
      data.fecha_fin,
      data.precio,
      data.estado ?? 'activa',
      data.notas ?? null,
    ],
  );
  return findById(rows[0].id);
};

export const update = async (id, data) => {
  const statement = buildUpdateQuery(TABLE, id, data, EDITABLE_COLUMNS);
  if (!statement) {
    return findById(id);
  }
  const { rowCount } = await query(
    statement.text.replace('RETURNING *', 'RETURNING id'),
    statement.values,
  );
  return rowCount === 0 ? null : findById(id);
};

export const remove = async (id) => {
  const { rows } = await query(
    `DELETE FROM ${TABLE} WHERE id = $1 RETURNING id, codigo`,
    [id],
  );
  return rows[0] || null;
};
