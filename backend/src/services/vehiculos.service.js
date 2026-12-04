import * as usuariosRepository from '../repositories/usuarios.repository.js';
import * as vehiculosRepository from '../repositories/vehiculos.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertEnum,
  assertMinLength,
  parseId,
  requireFields,
  TIPOS_VEHICULO,
} from '../utils/validators.js';

const normalizarPlaca = (placa) => String(placa).trim().toUpperCase();

const validarTipo = (tipo) => assertEnum(tipo, TIPOS_VEHICULO, 'tipo');

const validarUsuario = async (usuarioIdValue) => {
  const usuarioId = parseId(usuarioIdValue, 'usuario_id');
  const usuario = await usuariosRepository.findById(usuarioId);
  if (!usuario) {
    throw ApiError.notFound('Usuario no encontrado');
  }
  return usuarioId;
};

export const listar = async ({ usuario_id: usuarioIdValue } = {}) => {
  if (usuarioIdValue === undefined) {
    return vehiculosRepository.findAll();
  }
  const usuarioId = await validarUsuario(usuarioIdValue);
  return vehiculosRepository.findAll({ usuarioId });
};

export const obtener = async (idValue) => {
  const id = parseId(idValue);
  const vehiculo = await vehiculosRepository.findById(id);
  if (!vehiculo) {
    throw ApiError.notFound('Vehículo no encontrado');
  }
  return vehiculo;
};

export const crear = async (body = {}) => {
  requireFields(body, ['usuario_id', 'tipo', 'marca', 'modelo', 'placa']);

  const usuarioId = await validarUsuario(body.usuario_id);
  const tipo = validarTipo(body.tipo);
  const marca = assertMinLength(body.marca, 2, 'marca');
  const modelo = assertMinLength(body.modelo, 1, 'modelo');
  const placa = normalizarPlaca(body.placa);
  const color = body.color ? String(body.color).trim() : null;

  if (await vehiculosRepository.findByPlaca(placa)) {
    throw ApiError.conflict('La placa ya está registrada');
  }

  return vehiculosRepository.create({
    usuario_id: usuarioId,
    tipo,
    marca,
    modelo,
    placa,
    color,
  });
};

export const actualizar = async (idValue, body = {}) => {
  const id = parseId(idValue);
  const actual = await vehiculosRepository.findById(id);
  if (!actual) {
    throw ApiError.notFound('Vehículo no encontrado');
  }

  const cambios = {};

  if (body.usuario_id !== undefined) {
    cambios.usuario_id = await validarUsuario(body.usuario_id);
  }
  if (body.tipo !== undefined) {
    cambios.tipo = validarTipo(body.tipo);
  }
  if (body.marca !== undefined) {
    cambios.marca = assertMinLength(body.marca, 2, 'marca');
  }
  if (body.modelo !== undefined) {
    cambios.modelo = assertMinLength(body.modelo, 1, 'modelo');
  }
  if (body.placa !== undefined) {
    const placa = normalizarPlaca(body.placa);
    const existente = await vehiculosRepository.findByPlaca(placa, id);
    if (existente) {
      throw ApiError.conflict('La placa ya está registrada');
    }
    cambios.placa = placa;
  }
  if (body.color !== undefined) {
    cambios.color = body.color ? String(body.color).trim() : null;
  }

  return vehiculosRepository.update(id, cambios);
};

export const eliminar = async (idValue) => {
  const id = parseId(idValue);
  const eliminado = await vehiculosRepository.remove(id);
  if (!eliminado) {
    throw ApiError.notFound('Vehículo no encontrado');
  }
  return eliminado;
};
