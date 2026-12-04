import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import * as usuariosService from '../services/usuarios.service.js';

export const registro = asyncHandler(async (req, res) => {
  const usuario = await authService.registro(req.body);
  res.status(201).json({
    mensaje: 'Usuario registrado exitosamente',
    usuario,
  });
});

export const login = asyncHandler(async (req, res) => {
  const usuario = await authService.login(req.body);
  res.json({
    mensaje: 'Login exitoso',
    usuario,
  });
});

export const perfil = asyncHandler(async (req, res) => {
  const usuario = await usuariosService.obtener(req.params.id);
  res.json({ usuario });
});
