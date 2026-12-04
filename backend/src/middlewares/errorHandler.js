import { isProduction } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

/**
 * Traduce errores de la aplicación y de PostgreSQL a respuestas JSON
 * con el código HTTP adecuado (400, 401, 403, 404, 409, 500).
 */
export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Error interno del servidor';
  let details = err.details || null;

  // Errores comunes de PostgreSQL
  if (err.code === '23505') {
    status = 409;
    message = 'El registro ya existe (valor duplicado)';
    details = err.detail;
  } else if (err.code === '23503') {
    status = 400;
    message = 'Referencia inválida: el registro relacionado no existe';
  } else if (err.code === '23514') {
    status = 400;
    message = 'Un valor no cumple las restricciones de la base de datos';
  } else if (err.code === '22P02') {
    status = 400;
    message = 'Formato de dato inválido';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'El cuerpo de la petición no es un JSON válido';
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  const payload = { error: message };
  if (details) {
    payload.details = details;
  }
  if (!isProduction && err.stack) {
    payload.stack = err.stack;
  }

  res.status(status).json(payload);
};
