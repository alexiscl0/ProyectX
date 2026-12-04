import * as preciosRepository from '../repositories/precios.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertEnum,
  parseId,
  parsePrice,
  requireFields,
  MODALIDADES,
  TIPOS_VEHICULO,
} from '../utils/validators.js';

const validarCombinacion = async (tipo, modalidad, excludeId = null) => {
  const existente = await preciosRepository.findByTipoModalidad(
    tipo,
    modalidad,
    excludeId,
  );
  if (existente) {
    throw ApiError.conflict(
      `Ya existe un precio para ${tipo} / ${modalidad}`,
    );
  }
};

export const listar = () => preciosRepository.findAll();

export const obtener = async (idValue) => {
  const id = parseId(idValue);
  const precio = await preciosRepository.findById(id);
  if (!precio) {
    throw ApiError.notFound('Precio no encontrado');
  }
  return precio;
};

export const crear = async (body = {}) => {
  requireFields(body, ['tipo_vehiculo', 'modalidad', 'precio']);

  const tipo = assertEnum(body.tipo_vehiculo, TIPOS_VEHICULO, 'tipo_vehiculo');
  const modalidad = assertEnum(body.modalidad, MODALIDADES, 'modalidad');
  const precio = parsePrice(body.precio);

  await validarCombinacion(tipo, modalidad);

  return preciosRepository.create({
    tipo_vehiculo: tipo,
    modalidad,
    precio,
  });
};

export const actualizar = async (idValue, body = {}) => {
  const id = parseId(idValue);
  const actual = await preciosRepository.findById(id);
  if (!actual) {
    throw ApiError.notFound('Precio no encontrado');
  }

  const cambios = {};

  if (body.tipo_vehiculo !== undefined) {
    cambios.tipo_vehiculo = assertEnum(
      body.tipo_vehiculo,
      TIPOS_VEHICULO,
      'tipo_vehiculo',
    );
  }
  if (body.modalidad !== undefined) {
    cambios.modalidad = assertEnum(body.modalidad, MODALIDADES, 'modalidad');
  }
  if (body.precio !== undefined) {
    cambios.precio = parsePrice(body.precio);
  }

  const tipo = cambios.tipo_vehiculo ?? actual.tipo_vehiculo;
  const modalidad = cambios.modalidad ?? actual.modalidad;

  if (cambios.tipo_vehiculo !== undefined || cambios.modalidad !== undefined) {
    await validarCombinacion(tipo, modalidad, id);
  }

  return preciosRepository.update(id, cambios);
};

export const eliminar = async (idValue) => {
  const id = parseId(idValue);
  const eliminado = await preciosRepository.remove(id);
  if (!eliminado) {
    throw ApiError.notFound('Precio no encontrado');
  }
  return eliminado;
};
