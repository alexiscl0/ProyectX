import { asyncHandler } from '../utils/asyncHandler.js';
import * as preciosService from '../services/precios.service.js';

export const listar = asyncHandler(async (req, res) => {
  const precios = await preciosService.listar();
  res.json({ precios });
});

export const obtener = asyncHandler(async (req, res) => {
  const precio = await preciosService.obtener(req.params.id);
  res.json({ precio });
});

export const crear = asyncHandler(async (req, res) => {
  const precio = await preciosService.crear(req.body);
  res.status(201).json({
    mensaje: 'Precio creado exitosamente',
    precio,
  });
});

export const actualizar = asyncHandler(async (req, res) => {
  const precio = await preciosService.actualizar(req.params.id, req.body);
  res.json({
    mensaje: 'Precio actualizado exitosamente',
    precio,
  });
});

export const eliminar = asyncHandler(async (req, res) => {
  const precio = await preciosService.eliminar(req.params.id);
  res.json({
    mensaje: 'Precio eliminado exitosamente',
    precio,
  });
});
