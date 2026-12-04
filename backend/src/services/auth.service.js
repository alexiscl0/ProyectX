import bcrypt from 'bcryptjs';
import * as usuariosRepository from '../repositories/usuarios.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertEmail,
  assertEnum,
  assertMinLength,
  requireFields,
  ROLES,
} from '../utils/validators.js';

const SALT_ROUNDS = 10;

/**
 * Registra un usuario. La contraseña se almacena siempre como hash bcrypt.
 */
export const registro = async (body = {}) => {
  requireFields(body, ['nombre', 'email', 'password']);

  const nombre = assertMinLength(body.nombre, 3, 'nombre');
  const email = assertEmail(body.email);
  const password = assertMinLength(body.password, 6, 'password');
  const telefono = body.telefono ? String(body.telefono).trim() : null;
  const rol = body.rol ? assertEnum(body.rol, ROLES, 'rol') : 'cliente';

  const existing = await usuariosRepository.findByEmail(email);
  if (existing) {
    throw ApiError.conflict('El email ya está registrado');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  return usuariosRepository.create({
    nombre,
    email,
    password: passwordHash,
    telefono,
    rol,
  });
};

/**
 * Valida credenciales. Soporta contraseñas antiguas en texto plano
 * (las migra automáticamente a bcrypt al iniciar sesión).
 */
export const login = async (body = {}) => {
  requireFields(body, ['email', 'password']);

  const email = assertEmail(body.email);
  const usuario = await usuariosRepository.findAuthByEmail(email);

  if (!usuario) {
    throw ApiError.unauthorized('Credenciales incorrectas');
  }

  const isHashed = usuario.password.startsWith('$2');
  const passwordOk = isHashed
    ? await bcrypt.compare(String(body.password), usuario.password)
    : String(body.password) === usuario.password;

  if (!passwordOk) {
    throw ApiError.unauthorized('Credenciales incorrectas');
  }

  if (!isHashed) {
    const hash = await bcrypt.hash(String(body.password), SALT_ROUNDS);
    await usuariosRepository.updatePassword(usuario.id, hash);
  }

  const { password, ...usuarioPublico } = usuario;
  return usuarioPublico;
};
