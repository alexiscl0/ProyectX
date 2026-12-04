/**
 * Construye una consulta UPDATE dinámica usando una lista blanca de columnas.
 * Evita inyección SQL porque solo se interpolan nombres de columna permitidos.
 */
export const buildUpdateQuery = (table, id, data, allowedColumns) => {
  const entries = Object.entries(data).filter(
    ([column, value]) => allowedColumns.includes(column) && value !== undefined,
  );

  if (entries.length === 0) {
    return null;
  }

  const assignments = entries.map(([column], index) => `${column} = $${index + 1}`);
  const values = entries.map(([, value]) => value);
  values.push(id);

  return {
    text: `UPDATE ${table} SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values,
  };
};
