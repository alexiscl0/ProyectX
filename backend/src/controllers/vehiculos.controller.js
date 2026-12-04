import { asyncHandler } from '../utils/asyncHandler.js';
import * as vehiculosService from '../services/vehiculos.service.js';

export const listar = asyncHandler(async (req, res) => {
  const vehiculos = await vehiculosService.listar({
    usuario_id: req.query.usuario_id,
  });
  res.json({ vehiculos });
});

export const obtener = asyncHandler(async (req, res) => {
  const vehiculo = await vehiculosService.obtener(req.params.id);
  res.json({ vehiculo });
});

export const crear = asyncHandler(async (req, res) => {
  const vehiculo = await vehiculosService.crear(req.body);
  res.status(201).json({
    mensaje: 'Vehículo agregado exitosamente',
    vehiculo,
  });
});

export const actualizar = asyncHandler(async (req, res) => {
  const vehiculo = await vehiculosService.actualizar(req.params.id, req.body);
  res.json({
    mensaje: 'Vehículo actualizado exitosamente',
    vehiculo,
  });
});

export const eliminar = asyncHandler(async (req, res) => {
  const vehiculo = await vehiculosService.eliminar(req.params.id);
  res.json({
    mensaje: 'Vehículo eliminado exitosamente',
    vehiculo,
  });
});
