import { randomInt } from 'node:crypto';
import * as reservasRepository from '../repositories/reservas.repository.js';
import * as vehiculosRepository from '../repositories/vehiculos.repository.js';
import * as preciosRepository from '../repositories/precios.repository.js';
import * as usuariosRepository from '../repositories/usuarios.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertEnum,
  ESTADOS_RESERVA,
  MODALIDADES,
  parseDate,
  parseId,
  requireFields,
  TIPOS_VEHICULO,
} from '../utils/validators.js';

const generarCodigo = async () => {
  for (let intento = 0; intento < 10; intento += 1) {
    const codigo = `PKP-${randomInt(10000, 100000)}`;
    const existente = await reservasRepository.findByCodigo(codigo);
    if (!existente) {
      return codigo;
    }
  }
  throw ApiError.internal('No se pudo generar un código único de reserva');
};

const validarUsuario = async (usuarioIdValue) => {
  const usuarioId = parseId(usuarioIdValue, 'usuario_id');
  const usuario = await usuariosRepository.findById(usuarioId);
  if (!usuario) {
    throw ApiError.notFound('Usuario no encontrado');
  }
  return usuarioId;
};

const validarVehiculo = async (vehiculoIdValue, usuarioId) => {
  const vehiculoId = parseId(vehiculoIdValue, 'vehiculo_id');
  const vehiculo = await vehiculosRepository.findById(vehiculoId);

  if (!vehiculo) {
    throw ApiError.notFound('Vehículo no encontrado');
  }
  if (usuarioId && vehiculo.usuario_id !== usuarioId) {
    throw ApiError.badRequest('El vehículo no pertenece al usuario indicado');
  }
  return vehiculo;
};

const validarFechas = (fechaInicio, fechaFin) => {
  const inicio = parseDate(fechaInicio, 'fecha_inicio');
  const fin = parseDate(fechaFin, 'fecha_fin');

  if (new Date(fin) < new Date(inicio)) {
    throw ApiError.badRequest('La fecha de fin no puede ser anterior a la fecha de inicio');
  }
  return { inicio, fin };
};

const obtenerPrecio = async (tipo, modalidad) => {
  const precio = await preciosRepository.findByTipoModalidad(tipo, modalidad);
  if (!precio) {
    throw ApiError.notFound(
      `No hay un precio configurado para ${tipo} / ${modalidad}`,
    );
  }
  return precio.precio;
};

export const listar = async ({ usuario_id: usuarioIdValue, estado } = {}) => {
  const filtros = {};

  if (usuarioIdValue !== undefined) {
    filtros.usuarioId = await validarUsuario(usuarioIdValue);
  }
  if (estado !== undefined) {
    filtros.estado = assertEnum(estado, ESTADOS_RESERVA, 'estado');
  }

  return reservasRepository.findAll(filtros);
};

export const obtener = async (idValue) => {
  const id = parseId(idValue);
  const reserva = await reservasRepository.findById(id);
  if (!reserva) {
    throw ApiError.notFound('Reserva no encontrada');
  }
  return reserva;
};

export const crear = async (body = {}) => {
  requireFields(body, [
    'usuario_id',
    'vehiculo_id',
    'tipo_espacio',
    'modalidad',
    'fecha_inicio',
    'fecha_fin',
  ]);

  const usuarioId = await validarUsuario(body.usuario_id);
  await validarVehiculo(body.vehiculo_id, usuarioId);

  const tipo = assertEnum(body.tipo_espacio, TIPOS_VEHICULO, 'tipo_espacio');
  const modalidad = assertEnum(body.modalidad, MODALIDADES, 'modalidad');
  const { inicio, fin } = validarFechas(body.fecha_inicio, body.fecha_fin);
  const precio = await obtenerPrecio(tipo, modalidad);
  const codigo = await generarCodigo();

  return reservasRepository.create({
    codigo,
    usuario_id: usuarioId,
    vehiculo_id: parseId(body.vehiculo_id, 'vehiculo_id'),
    tipo_espacio: tipo,
    modalidad,
    fecha_inicio: inicio,
    fecha_fin: fin,
    precio,
    estado: body.estado
      ? assertEnum(body.estado, ESTADOS_RESERVA, 'estado')
      : 'activa',
    notas: body.notas ? String(body.notas).trim() : null,
  });
};

export const actualizar = async (idValue, body = {}) => {
  const id = parseId(idValue);
  const actual = await reservasRepository.findById(id);
  if (!actual) {
    throw ApiError.notFound('Reserva no encontrada');
  }

  const cambios = {};

  if (body.vehiculo_id !== undefined) {
    await validarVehiculo(body.vehiculo_id, actual.usuario_id);
    cambios.vehiculo_id = parseId(body.vehiculo_id, 'vehiculo_id');
  }

  if (body.tipo_espacio !== undefined) {
    cambios.tipo_espacio = assertEnum(
      body.tipo_espacio,
      TIPOS_VEHICULO,
      'tipo_espacio',
    );
  }

  if (body.modalidad !== undefined) {
    cambios.modalidad = assertEnum(body.modalidad, MODALIDADES, 'modalidad');
  }

  if (body.fecha_inicio !== undefined || body.fecha_fin !== undefined) {
    const { inicio, fin } = validarFechas(
      body.fecha_inicio ?? actual.fecha_inicio,
      body.fecha_fin ?? actual.fecha_fin,
    );
    cambios.fecha_inicio = inicio;
    cambios.fecha_fin = fin;
  }

  if (body.estado !== undefined) {
    cambios.estado = assertEnum(body.estado, ESTADOS_RESERVA, 'estado');
  }

  if (body.notas !== undefined) {
    cambios.notas = body.notas ? String(body.notas).trim() : null;
  }

  // El precio siempre se calcula desde la tabla de precios, nunca desde el cliente.
  const tipo = cambios.tipo_espacio ?? actual.tipo_espacio;
  const modalidad = cambios.modalidad ?? actual.modalidad;
  if (cambios.tipo_espacio !== undefined || cambios.modalidad !== undefined) {
    cambios.precio = await obtenerPrecio(tipo, modalidad);
  }

  return reservasRepository.update(id, cambios);
};

export const eliminar = async (idValue) => {
  const id = parseId(idValue);
  const eliminada = await reservasRepository.remove(id);
  if (!eliminada) {
    throw ApiError.notFound('Reserva no encontrada');
  }
  return eliminada;
};
