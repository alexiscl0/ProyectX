import { asyncHandler } from '../utils/asyncHandler.js';
import * as usuariosService from '../services/usuarios.service.js';

export const listar = asyncHandler(async (req, res) => {
  const usuarios = await usuariosService.listar();
  res.json({ usuarios });
});

export const obtener = asyncHandler(async (req, res) => {
  const usuario = await usuariosService.obtener(req.params.id);
  res.json({ usuario });
});

export const crear = asyncHandler(async (req, res) => {
  const usuario = await usuariosService.crear(req.body);
  res.status(201).json({
    mensaje: 'Usuario creado exitosamente',
    usuario,
  });
});

export const actualizar = asyncHandler(async (req, res) => {
  const usuario = await usuariosService.actualizar(req.params.id, req.body);
  res.json({
    mensaje: 'Usuario actualizado exitosamente',
    usuario,
  });
});

export const eliminar = asyncHandler(async (req, res) => {
  const usuario = await usuariosService.eliminar(req.params.id);
  res.json({
    mensaje: 'Usuario eliminado exitosamente',
    usuario,
  });
});
