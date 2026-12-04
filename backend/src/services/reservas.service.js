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

// Duración nominal de cada modalidad, en días.
// La reserva se cobra por periodos completos: 1 día, 30 días o 365 días.
const DIAS_POR_MODALIDAD = { diario: 1, mensual: 30, anual: 365 };
const MS_POR_DIA = 24 * 60 * 60 * 1000;

/**
 * Calcula el precio total de una reserva.
 * - Diario: tarifa diaria × días de reserva.
 * - Mensual: tarifa mensual × periodos de 30 días.
 * - Anual: tarifa anual × periodos de 365 días.
 * Una reserva de menos de un periodo completo paga como mínimo un periodo.
 */
export const calcularPrecioReserva = (
  precioBase,
  modalidad,
  fechaInicio,
  fechaFin,
) => {
  const duracion = DIAS_POR_MODALIDAD[modalidad];
  if (!duracion) {
    throw ApiError.badRequest(`Modalidad inválida: ${modalidad}`);
  }

  const aMilisegundos = (valor) =>
    valor instanceof Date ? valor.getTime() : Date.parse(valor);

  const inicio = aMilisegundos(fechaInicio);
  const fin = aMilisegundos(fechaFin);
  const dias = Math.max(0, Math.round((fin - inicio) / MS_POR_DIA));
  // Periodos completos + un día de gracia, para que un mes de 31 días o un
  // año bisiesto no cobren un periodo adicional.
  const periodosCompletos = Math.floor(dias / duracion);
  const resto = dias % duracion;
  const unidades = Math.max(1, periodosCompletos + (resto > 1 ? 1 : 0));
  const base = Number(precioBase);
  const total = Number((base * unidades).toFixed(2));

  return { dias, unidades, precioBase: base, total };
};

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
  const precioBase = await obtenerPrecio(tipo, modalidad);
  const { total: precio } = calcularPrecioReserva(
    precioBase,
    modalidad,
    inicio,
    fin,
  );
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
  // Se recalcula si cambia el tipo, la modalidad o cualquiera de las fechas.
  const cambioTarifa =
    cambios.tipo_espacio !== undefined ||
    cambios.modalidad !== undefined ||
    cambios.fecha_inicio !== undefined ||
    cambios.fecha_fin !== undefined;

  if (cambioTarifa) {
    const tipo = cambios.tipo_espacio ?? actual.tipo_espacio;
    const modalidad = cambios.modalidad ?? actual.modalidad;
    const inicio = cambios.fecha_inicio ?? actual.fecha_inicio;
    const fin = cambios.fecha_fin ?? actual.fecha_fin;
    const precioBase = await obtenerPrecio(tipo, modalidad);

    cambios.precio = calcularPrecioReserva(
      precioBase,
      modalidad,
      inicio,
      fin,
    ).total;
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
