import { asyncHandler } from '../utils/asyncHandler.js';
import * as reservasService from '../services/reservas.service.js';

export const listar = asyncHandler(async (req, res) => {
  const reservas = await reservasService.listar({
    usuario_id: req.query.usuario_id,
    estado: req.query.estado,
  });
  res.json({ reservas });
});

export const obtener = asyncHandler(async (req, res) => {
  const reserva = await reservasService.obtener(req.params.id);
  res.json({ reserva });
});

export const crear = asyncHandler(async (req, res) => {
  const reserva = await reservasService.crear(req.body);
  res.status(201).json({
    mensaje: 'Reserva creada exitosamente',
    reserva,
  });
});

export const actualizar = asyncHandler(async (req, res) => {
  const reserva = await reservasService.actualizar(req.params.id, req.body);
  res.json({
    mensaje: 'Reserva actualizada exitosamente',
    reserva,
  });
});

export const eliminar = asyncHandler(async (req, res) => {
  const reserva = await reservasService.eliminar(req.params.id);
  res.json({
    mensaje: 'Reserva eliminada exitosamente',
    reserva,
  });
});
