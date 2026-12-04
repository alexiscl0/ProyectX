import { ApiError } from './ApiError.js';

export const TIPOS_VEHICULO = ['moto', 'auto', 'camion'];
export const MODALIDADES = ['diario', 'mensual', 'anual'];
export const ESTADOS_RESERVA = ['activa', 'cancelada', 'finalizada'];
export const ROLES = ['cliente', 'admin'];

export const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

export const isEmail = (value) =>
  typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const parseId = (value, field = 'id') => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw ApiError.badRequest(`El campo "${field}" debe ser un entero positivo`);
  }
  return id;
};

export const parsePrice = (value, field = 'precio') => {
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0) {
    throw ApiError.badRequest(`El campo "${field}" debe ser un número mayor o igual a 0`);
  }
  return Number(price.toFixed(2));
};

export const parseDate = (value, field) => {
  if (!isNonEmptyString(value) || Number.isNaN(Date.parse(value))) {
    throw ApiError.badRequest(`El campo "${field}" debe ser una fecha válida (YYYY-MM-DD)`);
  }
  return value;
};

export const requireFields = (body, fields) => {
  const missing = fields.filter((field) => {
    const value = body?.[field];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missing.length > 0) {
    throw ApiError.badRequest('Faltan campos requeridos', { campos: missing });
  }
};

export const assertEnum = (value, allowed, field) => {
  if (!allowed.includes(value)) {
    throw ApiError.badRequest(
      `El campo "${field}" debe ser uno de: ${allowed.join(', ')}`,
    );
  }
  return value;
};

export const assertEmail = (value, field = 'email') => {
  if (!isEmail(value)) {
    throw ApiError.badRequest(`El campo "${field}" no es un correo válido`);
  }
  return value.trim().toLowerCase();
};

export const assertMinLength = (value, min, field) => {
  if (typeof value !== 'string' || value.trim().length < min) {
    throw ApiError.badRequest(`El campo "${field}" debe tener al menos ${min} caracteres`);
  }
  return value.trim();
};
